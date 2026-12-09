/**
 * The one file of core/ that imports RxJS: the type of a request, and its awaited response.
 *
 * Observable: a cold request: each subscription sends it once, and an unsubscribe aborts it.
 * lastValueFrom: the last value of a request, once it ends, for program/ and remote/.
 *
 * Each feature takes both from here, through #core, and imports no RxJS for them. The function
 * translates one call into RxJS and decides nothing.
 *
 * @example const answer = await lastValueFrom(around.network.send(request));
 */
import * as rxjs from 'rxjs';

export type Observable<T> = rxjs.Observable<T>;

/**
 * @param request - a cold request, which this subscribes to
 * @returns the last value the request gives, which rejects with its error or when it gives none
 */
export const lastValueFrom = <T>(request: Observable<T>) => rxjs.lastValueFrom(request);
