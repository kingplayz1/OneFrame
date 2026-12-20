import dns from "node:dns/promises";

export type EmailVerificationStatus =
  | "valid"
  | "typo"
  | "disposable"
  | "undeliverable"
  | "invalid"
  | "unverified";

export interface EmailVerificationResult {
  valid: boolean;
  status: EmailVerificationStatus;
  email: string;
  domain?: string;
  message: string;
  suggestion?: string;
  mxFound?: boolean;
  warning?: string;
}

const STRICT_EMAIL_RE =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

const DOMAIN_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmali.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.om": "gmail.com",
  "gmail.ocm": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmsil.com": "gmail.com",
  "yahoo.con": "yahoo.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yahoo.cm": "yahoo.com",
  "yhoo.com": "yahoo.com",
  "hotmail.con": "hotmail.com",
  "hotmial.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "hotmail.cm": "hotmail.com",
  "outlook.con": "outlook.com",
  "outlok.com": "outlook.com",
  "outllok.com": "outlook.com",
  "outloo.com": "outlook.com",
  "outlook.cm": "outlook.com",
  "icloud.con": "icloud.com",
  "iclod.com": "icloud.com",
  "icoud.com": "icloud.com",
  "icloud.cm": "icloud.com",
  "protonmial.com": "protonmail.com",
  "protonmail.con": "protonmail.com",
  "live.con": "live.com",
  "rediffmial.com": "rediffmail.com",
};

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "mailinator.net",
  "tempmail.com",
  "temp-mail.org",
  "temp-mail.io",
  "10minutemail.com",
  "10minutemail.net",
  "guerrillamail.com",
  "guerrillamail.org",
  "guerrillamail.net",
  "guerrillamailblock.com",
  "sharklasers.com",
  "grr.la",
  "yopmail.com",
  "yopmail.net",
  "trashmail.com",
  "trashmail.net",
  "dispostable.com",
  "fakeinbox.com",
  "getnada.com",
  "nada.email",
  "mohmal.com",
  "maildrop.cc",
  "throwawaymail.com",
  "mintemail.com",
  "emailondeck.com",
  "burnermail.io",
  "inboxbear.com",
  "mytemp.email",
  "mailnesia.com",
  "spamgourmet.com",
  "tmpmail.org",
  "tmpmail.net",
  "discard.email",
  "fakemailgenerator.com",
  "generator.email",
  "mailcatch.com",
  "tempinbox.com",
]);

const ROLE_WARNINGS = new Set(["noreply", "no-reply", "donotreply", "do-not-reply"]);

const mxCache = new Map<string, { found: boolean | null; expiresAt: number }>();
const CACHE_TTL_MS = 10 * 60 * 1000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("DNS_TIMEOUT")), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

async function checkDomainMailRecords(domain: string): Promise<boolean | null> {
  const cached = mxCache.get(domain);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.found;
  }

  let found: boolean | null = null;
  try {
    const mx = await withTimeout(dns.resolveMx(domain), 3000);
    found = Array.isArray(mx) && mx.some((record) => record.exchange && record.exchange.trim() !== "");
    if (!found) {
      // RFC 5321 fallback: check A record if no MX record exists
      const a = await withTimeout(dns.resolve4(domain), 2000).catch(() => []);
      found = Array.isArray(a) && a.length > 0;
    }
  } catch (err: unknown) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "ENOTFOUND" || code === "ENODATA") {
      // Double-check A record before marking undeliverable
      try {
        const a = await withTimeout(dns.resolve4(domain), 2000);
        found = Array.isArray(a) && a.length > 0;
      } catch (aErr: unknown) {
        const aCode =
          aErr && typeof aErr === "object" && "code" in aErr
            ? String((aErr as { code?: unknown }).code)
            : "";
        if (aCode === "ENOTFOUND" || aCode === "ENODATA") {
          found = false;
        } else {
          found = null; // transient/network DNS failure
        }
      }
    } else {
      // Timeout or restricted container DNS — fail open gracefully
      found = null;
    }
  }

  if (mxCache.size > 500) {
    const firstKey = mxCache.keys().next().value;
    if (firstKey) mxCache.delete(firstKey);
  }
  mxCache.set(domain, { found, expiresAt: Date.now() + CACHE_TTL_MS });
  return found;
}

export async function verifyEmailAddress(rawEmail: string): Promise<EmailVerificationResult> {
  const email = String(rawEmail ?? "").trim().toLowerCase();

  if (!email) {
    return {
      valid: false,
      status: "invalid",
      email,
      message: "Please enter an email address.",
    };
  }

  if (email.length > 254 || !STRICT_EMAIL_RE.test(email)) {
    return {
      valid: false,
      status: "invalid",
      email,
      message: "Enter a valid email format (for example, name@domain.com).",
    };
  }

  const atIndex = email.lastIndexOf("@");
  const local = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);
  const tld = domain.split(".").pop() || "";

  if (
    local.length > 64 ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..") ||
    domain.includes("..") ||
    tld.length < 2 ||
    /^\d+$/.test(tld)
  ) {
    return {
      valid: false,
      status: "invalid",
      email,
      domain,
      message: "Please check your email address — the format looks incomplete.",
    };
  }

  if (DOMAIN_TYPOS[domain]) {
    const suggested = `${local}@${DOMAIN_TYPOS[domain]}`;
    return {
      valid: false,
      status: "typo",
      email,
      domain,
      suggestion: suggested,
      message: `Looks like a typo in ${domain}. Did you mean ${suggested}?`,
    };
  }

  if (DISPOSABLE_DOMAINS.has(domain)) {
    return {
      valid: false,
      status: "disposable",
      email,
      domain,
      message: "Temporary or disposable emails aren't accepted. Use a real inbox so we can send your quote.",
    };
  }

  const warning = ROLE_WARNINGS.has(local)
    ? "This looks like a no-reply address — consider using an inbox we can reply to."
    : undefined;

  const mxFound = await checkDomainMailRecords(domain);
  if (mxFound === false) {
    return {
      valid: false,
      status: "undeliverable",
      email,
      domain,
      mxFound: false,
      message: `No mail server found for "${domain}". Please double-check the spelling.`,
    };
  }

  if (mxFound === null) {
    return {
      valid: true,
      status: "unverified",
      email,
      domain,
      warning,
      message: "Format looks valid (domain check skipped temporarily).",
    };
  }

  return {
    valid: true,
    status: "valid",
    email,
    domain,
    mxFound: true,
    warning,
    message: warning || `Verified domain (${domain}) · ready to receive quotes.`,
  };
}
