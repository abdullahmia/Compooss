import type { ConnectionScheme } from "@/lib/utils/connection-uri.util";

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
