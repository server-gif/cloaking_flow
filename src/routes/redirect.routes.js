// import { Router } from 'express';
// import { UAParser } from 'ua-parser-js';

// // Serves both /{short_code} and the older /go/{short_code} address.
// export function redirectRoutes(controller) {
//   const router = Router();
//   router.get(['/go/:code', '/:code'], (req, res, next) => {
//         const parser = new UAParser(req.headers["user-agent"]);
//     const device = parser.getResult();
//     const data = {
//         ip:
//             req.headers["x-forwarded-for"]?.split(",")[0]?.trim()
//             || req.socket.remoteAddress,

//         userAgent: req.headers["user-agent"],

//         device: device.device.type || "Desktop",

//         browser: device.browser.name,

//         os: device.os.name,

//         country: req.headers["cf-ipcountry"] || "Unknown",

//         referer: req.headers.referer || "Direct",

//         method: req.method,

//         endpoint: req.originalUrl,

//         timestamp: new Date().toISOString()
//     };
//     // console.log("API REQUEST:", data);
    
//     req.userDataset = data;
//     console.log("🚀 ~ redirectRoutes ~ req:", req)
//     // Express also sends HEAD here; it must not count as a click.
//     if (req.method !== 'GET' || !/^[\w-]+$/.test(req.params.code) || req.params.code === 'api') return next();
//     return controller.open(req, res);
//   });
//   return router;
// }



























import { Router } from "express";
import {UAParser} from "ua-parser-js";

// Meta browser detection - SERVER SIDE ONLY
function detectMetaBrowserServer(req) {
  const ua = req.headers["user-agent"] || "";
  const referer = req.headers.referer || "";
  const url = new URL(
    req.originalUrl,
    `http://${req.headers.host || "localhost"}`
  );

  // T1: User-Agent signature
  let browser = null;

  if (/WhatsApp\//i.test(ua)) browser = "WhatsApp";
  else if (/Instagram/i.test(ua)) browser = "Instagram";
  else if (/FBAV|FB_IAB|FB4A|FacebookLite/i.test(ua))
    browser = "Facebook";
  else if (/MetaStickerStudio|business-suite/i.test(ua))
    browser = "Meta Business Suite";
  else if (/OculusBrowser|Quest/i.test(ua))
    browser = "Meta Quest Browser";

  const byUserAgent = !!browser;

  // T2: Server-side mobile engine / device consistency
  const parser = new UAParser(ua);
  const parsed = parser.getResult();

  const deviceType = parsed.device.type || "desktop";

  const mobileOnly = ["WhatsApp", "Instagram", "Facebook"];
  const isMobileMeta = mobileOnly.includes(browser);

  // Unknown browser/device evidence is not proof.
  const mobileEngine =
    isMobileMeta
      ? deviceType === "mobile" || deviceType === "tablet"
      : true;

  // T3: Real touch capability cannot be verified server-side.
  const touchCapable = null;

  // Bonus: Native flags cannot be verified server-side.
  const nativeFlag = null;

  // Meta URL parameter evidence
  const metaParams = [
    "fbclid",
    "igshid",
    "mibextid",
    "_rdr",
  ];

  const foundParams = metaParams.filter((key) =>
    url.searchParams.has(key)
  );

  // Meta referrer evidence
  const metaReferer =
    /(^|\/\/)(l\.)?(www\.)?(facebook|instagram|whatsapp|fb|wa)\.(com|me)/i
      .test(referer);

  if (metaReferer) foundParams.push("referrer:meta");

  const paramEvidence = foundParams.join(",");

  // Server-side decision
  // const isMeta = byUserAgent && mobileEngine;

  // Browser Client Hints
const chMobile = req.headers["sec-ch-ua-mobile"];
const chPlatform = (req.headers["sec-ch-ua-platform"] || "")
  .replace(/"/g, "")
  .toLowerCase();

// Reject desktop browser pretending to be mobile
const clientHintsAvailable = chMobile !== undefined;

const clientHintsMobile =
  chMobile === "?1" &&
  ["android", "ios"].includes(chPlatform);

// Strict consistency check
const engineConsistent =
  clientHintsAvailable && clientHintsMobile;

// Final decision
const isMeta =
  byUserAgent &&
  mobileEngine &&
  engineConsistent;

  const spoofSuspected =
    byUserAgent && !mobileEngine;

  return {
    allowed: isMeta,
    browser,
    byUserAgent,
    nativeFlag,
    spoofSuspected,
    paramEvidence,

    tests: {
      uaSignature: byUserAgent,
      mobileEngine,
      touchCapable,
    },

    isFacebookOrInstagram:
      isMeta &&
      ["Facebook", "Instagram"].includes(browser),

    hasFbclid: url.searchParams.has("fbclid"),

    via: isMeta
      ? `server checks passed (${browser})`
      : spoofSuspected
        ? "rejected - mobile device check failed"
        : "rejected - no Meta browser signature",

    detectionSource: "server",
  };
}


// Main redirect routes
export function redirectRoutes(controller) {
  const router = Router();

  router.get(["/go/:code", "/:code"], (req, res, next) => {

    const parser = new UAParser(req.headers["user-agent"]);
    const device = parser.getResult();

    // Meta detection runs directly on API request
    const meta = detectMetaBrowserServer(req);

    // Complete request dataset
    const data = {
      ip:
        req.headers["cf-connecting-ip"] ||
        req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
        req.socket.remoteAddress,

      userAgent: req.headers["user-agent"] || "Unknown",

      device: device.device.type || "Desktop",

      browser: device.browser.name || "Unknown",

      os: device.os.name || "Unknown",

      country: req.headers["cf-ipcountry"] || "Unknown",

      referer: req.headers.referer || "Direct",

      method: req.method,

      endpoint: req.originalUrl,

      timestamp: new Date().toISOString(),

      // Meta detection information
      metaDetection: meta,
    };

    // Attach everything to Express request
    req.userDataset = data;


    // Ignore invalid requests
    if (
      req.method !== "GET" ||
      !/^[\w-]+$/.test(req.params.code) ||
      req.params.code === "api"
    ) {
      return next();
    }

    return controller.open(req, res);
  });

  return router;
}
