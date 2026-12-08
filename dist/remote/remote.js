import { made } from "./address.js";
import { fetched, read, request } from "./exchange.js";
export function remote(name, spec) {
    const given = spec;
    const server = given.public === true ? new Web() : new Server();
    made(server, name, given);
    return server;
}
class Server {
    get(path, schema, options = {}) {
        return read(this, path, schema, options);
    }
    post(path, body) {
        return request('POST', { remote: this, path, body });
    }
    put(path, body) {
        return request('PUT', { remote: this, path, body });
    }
    patch(path, body) {
        return request('PATCH', { remote: this, path, body });
    }
    delete(path) {
        return request('DELETE', { remote: this, path, body: undefined });
    }
}
// The four sends are `unknown` on its type, so no call of one compiles, and none exists to run.
class Web {
    get(url, responseType, options) {
        return fetched(this, url, responseType, options);
    }
}
