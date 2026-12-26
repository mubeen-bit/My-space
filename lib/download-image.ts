import { lookup } from "node:dns";
import type { IncomingMessage } from "node:http";
import { get } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { HttpError } from "./api";
import { MAX_BYTES } from "./images";

// Every IPv4 range that is not the public internet. IPv6 is never used.
const reserved = new BlockList();
for (const range of [
  "0.0.0.0/8", "10.0.0.0/8", "100.64.0.0/10", "127.0.0.0/8", "169.254.0.0/16", "172.16.0.0/12",
  "192.0.0.0/24", "192.0.2.0/24", "192.88.99.0/24", "192.168.0.0/16", "198.18.0.0/15",
  "198.51.100.0/24", "203.0.113.0/24", "224.0.0.0/3",
]) {
  const [address, bits] = range.split("/");
  reserved.addSubnet(address, Number(bits));
}

// The connection uses exactly the addresses checked here, so a host cannot answer with a
// public address for the check and a private one for the download.
const publicLookup: LookupFunction = (host, options, done) =>
  lookup(host, { family: 4, all: true }, (error, found) => {
    const refused =
      error ??
      (found.length === 0 || found.some(({ address }) => reserved.check(address))
        ? new Error("Not a public address.")
        : null);
    if (refused) done(refused, "", 4);
    else if (options.all) done(null, found);
    else done(null, found[0].address, 4);
  });

function open(url: URL, signal: AbortSignal): Promise<IncomingMessage> {
  if (url.protocol !== "https:" || url.port || url.username || url.password || isIP(url.hostname) || url.hostname.startsWith("[")) {
    throw new HttpError(400, "The image needs a normal https:// address.");
  }
  return new Promise((resolve, reject) => {
    get(url, {
      signal,
      family: 4,
      lookup: publicLookup,
      agent: false,
      headers: { accept: "image/*", "user-agent": "Mozilla/5.0 (compatible; image-download)" },
    }, resolve).on("error", reject);
  });
}

/** Downloads a file from the public internet: https only, no private network, 5 MB, 20 seconds. */
export async function downloadImage(address: string): Promise<Uint8Array<ArrayBuffer>> {
  if (!URL.canParse(address)) throw new HttpError(400, "The image needs a normal https:// address.");
  const signal = AbortSignal.timeout(20_000);
  let url = new URL(address);
  try {
    for (let hop = 0; hop < 4; hop++) {
      const response = await open(url, signal);
      const { statusCode = 0, headers } = response;
      if (statusCode >= 300 && statusCode < 400 && headers.location) {
        response.destroy();
        url = new URL(headers.location, url); // open() checks the new address like the first
        continue;
      }
      if (statusCode !== 200) {
        response.destroy();
        throw new HttpError(400, `The image address answered with status ${statusCode}.`);
      }
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of response as AsyncIterable<Buffer>) {
        size += chunk.length;
        // Leaving the loop closes the connection.
        if (size > MAX_BYTES) throw new HttpError(413, "The image can be at most 5 MB.");
        chunks.push(chunk);
      }
      return new Uint8Array(Buffer.concat(chunks));
    }
  } catch (error) {
    if (error instanceof HttpError) throw error;
    // Not logged or passed on: the address can hold a signature.
    throw new HttpError(400, "The image could not be downloaded from that address.");
  }
  throw new HttpError(400, "The image address redirects too often.");
}
