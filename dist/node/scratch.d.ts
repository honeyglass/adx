export declare function scratch(cwd: string | undefined): {
    directory: string;
    home: string;
    tmp: string;
    cwd: string;
    disk: import("../core/types.ts").Disk;
    scope: import("../core/types.ts").Scope;
    network: import("../core/remote.ts").Network;
    programs: import("../core/program.ts").Programs;
    remove: () => void;
};
export declare function seeded(seed: string, directory: string): void;
