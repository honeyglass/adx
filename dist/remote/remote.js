import { made } from "./address.js";
import { fetched, read, request } from "./exchange.js";
export function remote(name, at) {
    const given = at;
    const server = given.public === true ? new Web() : new Server();
    made(server, name, given);
    return server;
}
class Server {
    get(path, answer, options = {}) {
        return read(this, path, answer, options);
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
// The four sends are `never` on its type, so no call of one compiles, and none exists to run.
class Web {
    get(address, answer, options) {
        return fetched(this, address, answer, options.at);
    }
}
