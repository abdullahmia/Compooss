/**
 * The hosts in a MongoDB URI, e.g. "cluster0.abc.mongodb.net" or
 * "db1:27017,db2:27017". Everything up to the last "@" is dropped, so
 * credentials never show, even with unencoded characters in the password.
 */
export function connectionHosts(uri: string): string {
  const rest = uri.replace(/^mongodb(\+srv)?:\/\//, "");
  const at = rest.lastIndexOf("@");
  return (at === -1 ? rest : rest.slice(at + 1)).split(/[/?]/)[0];
}

export type ConnectionScheme = "mongodb" | "mongodb+srv";

/** A connection string split into the parts the connection form edits. */
export type ConnectionStringParts = {
  scheme: ConnectionScheme;
  /** "user:password@" exactly as written, or "". */
  auth: string;
  hosts: string[];
  /** e.g. "/admin", "/" or "". */
  path: string;
  /** The query without its "?", e.g. "replicaSet=rs0&tls=true". */
  options: string;
};

export const DEFAULT_MONGODB_PORT = 27017;

// Splits the URI the same way the driver does (mongodb-connection-string-url),
// so a string that parses here has the hosts the driver will see.
const CONNECTION_STRING_REGEX =
  /^(mongodb(?:\+srv)?):\/\/((?:[^:@]*(?::[^@]*)?@)?)((?!:)[^/?@]*)([^?]*)(?:\?(.*))?$/i;

/** Returns null when the string isn't a mongodb:// or mongodb+srv:// URI. */
export function parseConnectionString(
  uri: string,
): ConnectionStringParts | null {
  const match = uri.match(CONNECTION_STRING_REGEX);
  if (!match) return null;
  const [, scheme, auth, hosts, path, options = ""] = match;
  return {
    scheme: scheme.toLowerCase() as ConnectionScheme,
    auth,
    hosts: hosts.split(","),
    path,
    options,
  };
}

export function formatConnectionString({
  scheme,
  auth,
  hosts,
  path,
  options,
}: ConnectionStringParts): string {
  // Options must follow a "/", as in "mongodb://host/?directConnection=true".
  const pathname = options && !path ? "/" : path;
  return `${scheme}://${auth}${hosts.join(",")}${pathname}${options ? `?${options}` : ""}`;
}

const optionKey = (pair: string) => pair.split("=")[0].toLowerCase();

function decodeComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

// Leaves "$", ",", "/" and ":" readable, e.g. "authSource=$external" or
// "authMechanismProperties=SERVICE_NAME:mongodb"; they're all safe in a query.
const encodeOptionValue = (value: string) =>
  encodeURIComponent(value).replace(/%(24|2C|2F|3A)/gi, decodeURIComponent);

/**
 * The decoded value, read the way the driver reads it ("+" is a space).
 * Option names are case-insensitive, as they are to the driver.
 */
export function getConnectionOption(
  parts: ConnectionStringParts,
  name: string,
): string | undefined {
  const pair = parts.options
    .split("&")
    .find((p) => optionKey(p) === name.toLowerCase());
  if (pair === undefined) return undefined;
  const eq = pair.indexOf("=");
  return eq === -1 ? "" : decodeComponent(pair.slice(eq + 1).replace(/\+/g, " "));
}

/**
 * Sets an option, encoding the value, or removes it when `value` is undefined.
 * Other options keep their order and encoding.
 */
export function setConnectionOption(
  parts: ConnectionStringParts,
  name: string,
  value: string | undefined,
): ConnectionStringParts {
  const pairs = parts.options.split("&").filter(Boolean);
  const index = pairs.findIndex((p) => optionKey(p) === name.toLowerCase());
  if (value === undefined) {
    if (index !== -1) pairs.splice(index, 1);
  } else if (index === -1) {
    pairs.push(`${name}=${encodeOptionValue(value)}`);
  } else {
    pairs[index] = `${pairs[index].split("=")[0]}=${encodeOptionValue(value)}`;
  }
  return { ...parts, options: pairs.join("&") };
}

/** Splits "host:port" or "[::1]:port"; `port` is undefined when absent. */
export function splitHost(host: string): { hostname: string; port?: string } {
  const [, hostname, port] = host.match(/^(\[[^\]]*\]|[^:]*)(?::([\s\S]*))?$/)!;
  return { hostname, port };
}

/**
 * SRV takes a single hostname without a port and can't connect directly, so
 * switching to it keeps only the first host. Switching back gives that host
 * the default port.
 */
export function setConnectionScheme(
  parts: ConnectionStringParts,
  scheme: ConnectionScheme,
): ConnectionStringParts {
  if (scheme === parts.scheme) return parts;
  const { hostname, port } = splitHost(parts.hosts[0]);
  if (scheme === "mongodb+srv") {
    return {
      ...setConnectionOption(parts, "directConnection", undefined),
      scheme,
      hosts: [hostname],
    };
  }
  return {
    ...parts,
    scheme,
    hosts: [hostname ? `${hostname}:${port ?? DEFAULT_MONGODB_PORT}` : ""],
  };
}

/**
 * Adds a host after `index`, on the same hostname and the next port, the way
 * replica set members on one machine usually run. A direct connection needs
 * exactly one host, so it's turned off.
 */
export function addConnectionHost(
  parts: ConnectionStringParts,
  index: number,
): ConnectionStringParts {
  const { hostname, port } = splitHost(parts.hosts[index]);
  const nextPort = (Number(port) || DEFAULT_MONGODB_PORT) + 1;
  const hosts = [...parts.hosts];
  hosts.splice(index + 1, 0, `${hostname || "localhost"}:${nextPort}`);
  return {
    ...setConnectionOption(parts, "directConnection", undefined),
    hosts,
  };
}

/** A message for a host the driver would reject, or null. */
export function validateHost(
  host: string,
  scheme: ConnectionScheme,
): string | null {
  const { hostname, port } = splitHost(host);
  if (!hostname) {
    return "Enter a hostname, IP address or socket path.";
  }
  if (port === undefined) return null;
  if (scheme === "mongodb+srv") {
    return "A mongodb+srv hostname cannot have a port number.";
  }
  if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
    return "Port must be a number from 1 to 65535.";
  }
  return null;
}

/** The decoded username and password, "" when absent. */
export function getCredentials(parts: ConnectionStringParts): {
  username: string;
  password: string;
} {
  const userinfo = parts.auth.slice(0, -1);
  const colon = userinfo.indexOf(":");
  return {
    username: decodeComponent(colon === -1 ? userinfo : userinfo.slice(0, colon)),
    password: colon === -1 ? "" : decodeComponent(userinfo.slice(colon + 1)),
  };
}

/**
 * Writes encoded credentials, or drops them when both are empty. A password
 * without a username is kept, so it isn't lost mid-edit, though the driver
 * rejects it.
 */
export function setCredentials(
  parts: ConnectionStringParts,
  { username, password }: { username: string; password: string },
): ConnectionStringParts {
  if (!username && !password) return { ...parts, auth: "" };
  const secret = password ? `:${encodeURIComponent(password)}` : "";
  return { ...parts, auth: `${encodeURIComponent(username)}${secret}@` };
}

/** authMechanismProperties as a record, e.g. { SERVICE_NAME: "mongodb" }. */
export function getMechanismProperties(
  parts: ConnectionStringParts,
): Record<string, string> {
  const properties: Record<string, string> = {};
  const value = getConnectionOption(parts, "authMechanismProperties");
  for (const pair of value ? value.split(",") : []) {
    // Like the driver, split on the first ":", so values may hold more.
    const colon = pair.indexOf(":");
    if (colon > 0) properties[pair.slice(0, colon)] = pair.slice(colon + 1);
  }
  return properties;
}

/** Sets one property, or removes it when `value` is empty. */
export function setMechanismProperty(
  parts: ConnectionStringParts,
  key: string,
  value: string | undefined,
): ConnectionStringParts {
  const properties = getMechanismProperties(parts);
  if (value) properties[key] = value;
  else delete properties[key];
  const serialized = Object.entries(properties)
    .map(([k, v]) => `${k}:${v}`)
    .join(",");
  return setConnectionOption(
    parts,
    "authMechanismProperties",
    serialized || undefined,
  );
}

export type AuthMethod = "password" | "oidc" | "x509" | "kerberos" | "ldap" | "aws";

// Every method but username/password signs in against $external.
const EXTERNAL_MECHANISMS: Record<Exclude<AuthMethod, "password">, string> = {
  oidc: "MONGODB-OIDC",
  x509: "MONGODB-X509",
  kerberos: "GSSAPI",
  ldap: "PLAIN",
  aws: "MONGODB-AWS",
};

/** No mechanism, or a SCRAM one, reads as username/password. */
export function getAuthMethod(parts: ConnectionStringParts): AuthMethod {
  const mechanism = getConnectionOption(parts, "authMechanism")?.toUpperCase();
  const method = Object.keys(EXTERNAL_MECHANISMS).find(
    (m) => EXTERNAL_MECHANISMS[m as keyof typeof EXTERNAL_MECHANISMS] === mechanism,
  );
  return (method as AuthMethod | undefined) ?? "password";
}

/**
 * Switching methods clears the credentials and every auth option, then sets
 * the new method's mechanism and $external source, since fields don't carry
 * over between methods.
 */
export function setAuthMethod(
  parts: ConnectionStringParts,
  method: AuthMethod,
): ConnectionStringParts {
  if (method === getAuthMethod(parts)) return parts;
  let next = setCredentials(parts, { username: "", password: "" });
  for (const name of [
    "authMechanism",
    "authSource",
    "authMechanismProperties",
    "gssapiServiceName",
  ]) {
    next = setConnectionOption(next, name, undefined);
  }
  if (method === "password") return next;
  next = setConnectionOption(next, "authMechanism", EXTERNAL_MECHANISMS[method]);
  return setConnectionOption(next, "authSource", "$external");
}
