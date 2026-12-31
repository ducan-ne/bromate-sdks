// Made from the public API of Bromate. What is changed here is lost the next time.

import { ApiError } from '../errors.ts'
import type {
  AlreadyCalled,
  BrowserIsPrivate,
  BrowserNeeded,
  BrowserNotFound,
  BrowserOffline,
  CallStopped,
  DownloadNotFound,
  FileNotFound,
  FileRefused,
  HandoffNotFound,
  InvalidRequest,
  MaybeSent,
  NeedsConfirmation,
  NoPage,
  NotAllowed,
  NotSignedIn,
  PageNotRead,
  PagesNotAllowed,
  SessionInUse,
  SessionNotFound,
  SiteFailed,
  SiteFunctionNotFound,
  SiteNotAllowed,
  TooManySessions,
  Unauthorized,
  WrongArguments,
} from './types.ts'

/**
 * A call with the same `callKey` was made before, and did what it was to do. Nothing was done this
 * time.
 */
export class AlreadyCalledError extends ApiError {
  override readonly name = 'AlreadyCalledError'
  declare readonly body: AlreadyCalled
}

/** The browser is private, so only devices that were let in at the browser can work in it. */
export class BrowserIsPrivateError extends ApiError {
  override readonly name = 'BrowserIsPrivateError'
  declare readonly body: BrowserIsPrivate
}

/** No browser was given, and there isn’t exactly one online that this key may use. */
export class BrowserNeededError extends ApiError {
  override readonly name = 'BrowserNeededError'
  declare readonly body: BrowserNeeded
}

/** There is no such browser, or you don’t see it. */
export class BrowserNotFoundError extends ApiError {
  override readonly name = 'BrowserNotFoundError'
  declare readonly body: BrowserNotFound
}

/** The browser isn’t connected to Bromate now. */
export class BrowserOfflineError extends ApiError {
  override readonly name = 'BrowserOfflineError'
  declare readonly body: BrowserOffline
}

/**
 * A person stopped it or works there now, it took too long, or the browser went away. Nothing was sent
 * or changed.
 */
export class CallStoppedError extends ApiError {
  override readonly name = 'CallStoppedError'
  declare readonly body: CallStopped
}

/** There is no such download in this session, or it isn’t over yet. */
export class DownloadNotFoundError extends ApiError {
  override readonly name = 'DownloadNotFoundError'
  declare readonly body: DownloadNotFound
}

/** There is no such file in this session. */
export class FileNotFoundError extends ApiError {
  override readonly name = 'FileNotFoundError'
  declare readonly body: FileNotFound
}

/** This can’t be done with the file. `reason` says why. */
export class FileRefusedError extends ApiError {
  override readonly name = 'FileRefusedError'
  declare readonly body: FileRefused
}

/** Nothing was asked with this id in this session. */
export class HandoffNotFoundError extends ApiError {
  override readonly name = 'HandoffNotFoundError'
  declare readonly body: HandoffNotFound
}

/** Something in the request is missing or wrong. `message` says what. */
export class InvalidRequestError extends ApiError {
  override readonly name = 'InvalidRequestError'
  declare readonly body: InvalidRequest
}

/**
 * It isn’t known whether the site did it. Don’t send this again before you looked, or it may be done
 * twice.
 */
export class MaybeSentError extends ApiError {
  override readonly name = 'MaybeSentError'
  declare readonly body: MaybeSent
}

/**
 * It would send something, and this key has to ask a person first. Nothing was sent. After a yes, send
 * the same again with `confirmed`.
 */
export class NeedsConfirmationError extends ApiError {
  override readonly name = 'NeedsConfirmationError'
  declare readonly body: NeedsConfirmation
}

/** No program is connected to the session, or it has no page open. */
export class NoPageError extends ApiError {
  override readonly name = 'NoPageError'
  declare readonly body: NoPage
}

/** You see the browser, and may not do this with it. */
export class NotAllowedError extends ApiError {
  override readonly name = 'NotAllowedError'
  declare readonly body: NotAllowed
}

/** Nobody is signed in to the site in this browser. */
export class NotSignedInError extends ApiError {
  override readonly name = 'NotSignedInError'
  declare readonly body: NotSignedIn
}

/** The browser couldn’t read the page. `reason` says why. */
export class PageNotReadError extends ApiError {
  override readonly name = 'PageNotReadError'
  declare readonly body: PageNotRead
}

/** This key only calls functions of sites, and doesn’t work in pages. */
export class PagesNotAllowedError extends ApiError {
  override readonly name = 'PagesNotAllowedError'
  declare readonly body: PagesNotAllowed
}

/** A program is connected to the session over CDP. */
export class SessionInUseError extends ApiError {
  override readonly name = 'SessionInUseError'
  declare readonly body: SessionInUse
}

/** The session is over, or another key opened it. */
export class SessionNotFoundError extends ApiError {
  override readonly name = 'SessionNotFoundError'
  declare readonly body: SessionNotFound
}

/** The site refused, or answered with something else than expected. */
export class SiteFailedError extends ApiError {
  override readonly name = 'SiteFailedError'
  declare readonly body: SiteFailed
}

/** There is no such site, or it has no such function. `message` has the names there are. */
export class SiteFunctionNotFoundError extends ApiError {
  override readonly name = 'SiteFunctionNotFoundError'
  declare readonly body: SiteFunctionNotFound
}

/** This key may not do that on the site. */
export class SiteNotAllowedError extends ApiError {
  override readonly name = 'SiteNotAllowedError'
  declare readonly body: SiteNotAllowed
}

/** This key has as many sessions open as it may. */
export class TooManySessionsError extends ApiError {
  override readonly name = 'TooManySessionsError'
  declare readonly body: TooManySessions
}

/** The key is missing or wrong, or it was removed. */
export class UnauthorizedError extends ApiError {
  override readonly name = 'UnauthorizedError'
  declare readonly body: Unauthorized
}

/** The function doesn’t take what is in `args`. `message` says why. */
export class WrongArgumentsError extends ApiError {
  override readonly name = 'WrongArgumentsError'
  declare readonly body: WrongArguments
}

/** By what an answer says it is. */
export const errorClasses: Readonly<Record<string, typeof ApiError>> = {
  AlreadyCalled: AlreadyCalledError,
  BrowserIsPrivate: BrowserIsPrivateError,
  BrowserNeeded: BrowserNeededError,
  BrowserNotFound: BrowserNotFoundError,
  BrowserOffline: BrowserOfflineError,
  CallStopped: CallStoppedError,
  DownloadNotFound: DownloadNotFoundError,
  FileNotFound: FileNotFoundError,
  FileRefused: FileRefusedError,
  HandoffNotFound: HandoffNotFoundError,
  InvalidRequest: InvalidRequestError,
  MaybeSent: MaybeSentError,
  NeedsConfirmation: NeedsConfirmationError,
  NoPage: NoPageError,
  NotAllowed: NotAllowedError,
  NotSignedIn: NotSignedInError,
  PageNotRead: PageNotReadError,
  PagesNotAllowed: PagesNotAllowedError,
  SessionInUse: SessionInUseError,
  SessionNotFound: SessionNotFoundError,
  SiteFailed: SiteFailedError,
  SiteFunctionNotFound: SiteFunctionNotFoundError,
  SiteNotAllowed: SiteNotAllowedError,
  TooManySessions: TooManySessionsError,
  Unauthorized: UnauthorizedError,
  WrongArguments: WrongArgumentsError,
}
