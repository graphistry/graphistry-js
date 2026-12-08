import { catchError, map, of } from '@graphistry/client-api';

export function caughtCommand({ g, createOperator, tolerateLoadErrors, msg, payload }) {
    let command;
    try {
        command = of(g).pipe(createOperator());
    } catch (error) {
        command = of(g).pipe(map(() => { throw error; }));
    }
    return command.pipe(catchError(err => {
        console.error(msg, payload, err);
        if (tolerateLoadErrors) {
            return of(g.updateStateWithResult({ msg, err }));
        }
        throw err;
    }));
}
