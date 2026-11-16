import type { AuthType } from "@compooss/types";
import type { ConnectionScheme } from "@/lib/utils/connection-uri.util";

export const AUTH_METHODS: {
  value: AuthType;
  label: string;
  description: string;
}[] = [
  {
    value: "default",
    label: "Default",
    description: "No authentication or credentials in URI",
  },
  {
    value: "password",
    label: "Username / Password",
    description: "SCRAM-SHA-1 or SCRAM-SHA-256",
  },
  {
    value: "ldap",
    label: "LDAP",
    description: "Lightweight Directory Access Protocol",
  },
  {
    value: "kerberos",
    label: "Kerberos",
    description: "GSSAPI / Kerberos authentication",
  },
] as const;

export const CONNECTION_SCHEMES: {
  value: ConnectionScheme;
  description: string;
}[] = [
  {
    value: "mongodb",
    description:
      "Standard connection string format, for a standalone server, a replica set or a sharded cluster.",
  },
  {
    value: "mongodb+srv",
    description:
      "DNS seed list format. The hostname is a DNS SRV record that lists the servers, as with Atlas clusters. TLS is on by default.",
  },
];
