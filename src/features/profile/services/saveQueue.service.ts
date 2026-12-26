import { type AppError, toAppError } from '@/core/errors';

import { ANSWER_KEYS, type AnswerKey, type ProfileAnswers } from '../schemas/answers.schema';
import {
  hasFittingTarget,
  hasNoAnswers,
  isSameAnswer,
  listAnswered,
  mergeAnswers,
  omitAnswers,
  pickAnswers,
  TARGET_KEYS,
} from './answers.service';
import { cleanUnsaved, findRefusedKeys, listUnchanged, omitRefusedAgain } from './unsaved.service';

import type { Profile } from '../schemas/profile.schema';
import type { SaveQueuePorts, SaveQueueState } from '../types/saveQueue.types';

const MS_PER_SECOND = 1_000;
/** For a 429 that doesn't say how long. The limit counts per minute. */
const DEFAULT_WAIT_SEC = 60;

const isSameBody = (one: ProfileAnswers, other: ProfileAnswers): boolean =>
  ANSWER_KEYS.every((key) => isSameAnswer(one[key], other[key]));

/**
 * Saves the answers of one user: one request at a time, always with everything that is unsaved. It
 * never repeats a request by itself, except once after a 429.
 */
export class SaveQueue {
  private state: SaveQueueState = { unsaved: {}, refused: {}, saveState: 'saved' };
  private readonly listeners = new Set<() => void>();
  private isStopped = false;
  private isSending = false;
  /**
   * Were sent, and nobody knows if they arrived. So the backend may have another answer than
   * `getSaved` says, and they have to be sent even when they look saved.
   */
  private uncertain: ReadonlySet<AnswerKey> = new Set();
  private waitTimer: ReturnType<typeof setTimeout> | undefined;
  private hasWaited = false;
  /** Was refused without a reason that we understand. The same again would be refused again. */
  private hopeless: ProfileAnswers | null = null;

  constructor(
    stored: ProfileAnswers,
    private readonly ports: SaveQueuePorts,
  ) {
    this.setUnsaved(stored);
  }

  getState = (): SaveQueueState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Takes answers in and sends them in the background. Returns all answers as they are now. */
  save = (added: ProfileAnswers): ProfileAnswers => {
    if (this.isStopped) return mergeAnswers(this.getAnswers(), added);
    const changed = omitRefusedAgain(added, this.state.refused);
    const unsaved = this.withKeptTarget({ ...this.state.unsaved, ...changed });
    // With another goal or weight, a refused target may be fine, or not needed at all.
    const isTargetFreed = changed.goal !== undefined || changed.weightKg !== undefined;
    const settled = [...listAnswered(changed), ...(isTargetFreed ? TARGET_KEYS : [])];
    this.setUnsaved(unsaved, { refused: omitAnswers(this.state.refused, settled) });
    void this.send();
    return this.getAnswers();
  };

  /** Sends what is still unsaved, unless it is on its way or has to wait. */
  resume = (): void => void this.send();

  /** The same when the user asks for it. Then even a hopeless request gets one more try. */
  retry = (): void => {
    this.hopeless = null;
    void this.send();
  };

  /** For signing out. Whatever still arrives after this is ignored. */
  stop = (): void => {
    this.isStopped = true;
    clearTimeout(this.waitTimer);
  };

  private getAnswers(): ProfileAnswers {
    return mergeAnswers(this.ports.getSaved(), this.state.unsaved);
  }

  private update(changes: Partial<SaveQueueState>): void {
    this.state = { ...this.state, ...changes };
    this.listeners.forEach((listener) => listener());
  }

  private setUnsaved(unsaved: ProfileAnswers, changes: Partial<SaveQueueState> = {}): void {
    const cleaned = cleanUnsaved(unsaved, this.ports.getSaved(), this.uncertain);
    this.update({ ...changes, unsaved: cleaned });
    this.ports.keep(cleaned);
  }

  /** A goal or weight that is on its way may clear the target that the user still sees. */
  private withKeptTarget(unsaved: ProfileAnswers): ProfileAnswers {
    const answers = mergeAnswers(this.ports.getSaved(), unsaved);
    const mayBeCleared = this.uncertain.has('goal') || this.uncertain.has('weightKg');
    if (!mayBeCleared || !hasFittingTarget(answers)) return unsaved;
    this.uncertain = new Set([...this.uncertain, ...TARGET_KEYS]);
    return { ...unsaved, ...pickAnswers(answers, TARGET_KEYS) };
  }

  private async send(): Promise<void> {
    if (this.isStopped || this.isSending || this.waitTimer !== undefined) return;
    const sent = this.state.unsaved;
    if (hasNoAnswers(sent)) {
      if (this.state.saveState !== 'saved') this.update({ saveState: 'saved' });
      return;
    }
    if (this.hopeless && isSameBody(this.hopeless, sent)) return;

    const uncertainBefore = this.uncertain;
    this.uncertain = new Set([...uncertainBefore, ...listAnswered(sent)]);
    this.isSending = true;
    this.update({ saveState: 'saving' });
    try {
      const profile = await this.ports.send(sent);
      if (!this.isStopped) await this.finish(sent, profile);
    } catch (error) {
      if (!this.isStopped) this.handleFailure(toAppError(error), sent, uncertainBefore);
    }
  }

  private async finish(sent: ProfileAnswers, profile: Profile): Promise<void> {
    await this.ports.setSaved(profile);
    if (this.isStopped) return;
    this.isSending = false;
    this.uncertain = new Set();
    this.hasWaited = false;
    this.hopeless = null;
    this.setUnsaved(omitAnswers(this.state.unsaved, listUnchanged(this.state.unsaved, sent)));
    void this.send();
  }

  private handleFailure(
    error: AppError,
    sent: ProfileAnswers,
    uncertainBefore: ReadonlySet<AnswerKey>,
  ): void {
    this.isSending = false;
    switch (error.code) {
      case 'VALIDATION':
        // Nothing of it was saved.
        this.uncertain = uncertainBefore;
        this.handleRefusal(error, sent);
        return;
      case 'RATE_LIMITED':
        this.uncertain = uncertainBefore;
        this.wait(error.options.retryAfterSec ?? DEFAULT_WAIT_SEC);
        return;
      default:
        this.update({ saveState: 'failed' });
    }
  }

  private handleRefusal(error: AppError, sent: ProfileAnswers): void {
    const { unsaved, refused } = this.state;
    const refusedKeys = findRefusedKeys(error, sent);
    if (refusedKeys.length === 0) {
      this.hopeless = sent;
      this.update({ saveState: 'failed' });
    } else {
      // An answer that was changed in the meantime gets its own chance.
      const unchanged = listUnchanged(unsaved, sent).filter(
        (key) => refusedKeys.includes(key) && unsaved[key] !== undefined,
      );
      this.setUnsaved(omitAnswers(unsaved, unchanged), {
        refused: { ...refused, ...pickAnswers(sent, unchanged) },
      });
      // It may be refused because another phone has changed the profile.
      this.ports.reload();
    }
    // One request without the refused answers saves the others.
    void this.send();
  }

  private wait(seconds: number): void {
    this.update({ saveState: 'waiting' });
    this.waitTimer = setTimeout(() => {
      this.waitTimer = undefined;
      if (this.hasWaited) {
        // Still too many. From now on only the user or the next answer tries again.
        this.update({ saveState: 'failed' });
        return;
      }
      this.hasWaited = true;
      void this.send();
    }, seconds * MS_PER_SECOND);
  }
}
