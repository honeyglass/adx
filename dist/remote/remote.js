import { made } from "./address.js";
import { fetched, read, request } from "./exchange.js";
export function remote(name, at) {
    const given = at;
    const server = given.public === true ? new Web() : new Server();
    made(server, name, given);
    return server;
}
class Server {
    get(path, response, options = {}) {
        return read(this, path, response, options);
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
    get(address, response, options) {
        return fetched(this, address, response, options);
    }
}
