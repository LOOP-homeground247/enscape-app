import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { DEFAULT_ROLE, type AuthUser, type StoredUser } from "@/lib/auth/types";
import { hashPassword } from "@/lib/auth/password";

type UserStore = {
  users: StoredUser[];
};

const storePath = path.join(process.cwd(), ".data", "users.json");

let writeQueue: Promise<unknown> = Promise.resolve();

function toPublicUser(user: StoredUser): AuthUser {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    department: user.department,
  };
}

async function readStore(): Promise<UserStore> {
  try {
    const raw = await readFile(storePath, "utf8");
    const parsed = JSON.parse(raw) as UserStore;
    return { users: Array.isArray(parsed.users) ? parsed.users : [] };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { users: [] };
    }
    throw error;
  }
}

async function writeStore(store: UserStore) {
  await mkdir(path.dirname(storePath), { recursive: true });
  const tempPath = `${storePath}.${process.pid}.tmp`;
  await writeFile(tempPath, `${JSON.stringify(store, null, 2)}\n`, "utf8");
  await rename(tempPath, storePath);
}

function enqueue<T>(task: () => Promise<T>) {
  const run = writeQueue.then(task, task);
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export async function findUserByUsername(username: string) {
  const store = await readStore();
  return store.users.find((user) => user.username === username) ?? null;
}

export async function findUserById(id: string) {
  const store = await readStore();
  const user = store.users.find((item) => item.id === id);
  return user ? toPublicUser(user) : null;
}

export async function createUser(input: {
  department: string;
  name: string;
  username: string;
  password: string;
}) {
  return enqueue(async () => {
    const store = await readStore();
    if (store.users.some((user) => user.username === input.username)) {
      return { error: "CONFLICT" as const };
    }
    const user: StoredUser = {
      id: `usr_${crypto.randomUUID().slice(0, 8)}`,
      username: input.username,
      name: input.name,
      department: input.department,
      role: DEFAULT_ROLE,
      passwordHash: await hashPassword(input.password),
      createdAt: new Date().toISOString(),
    };
    store.users.push(user);
    await writeStore(store);
    return { user: toPublicUser(user) };
  });
}
