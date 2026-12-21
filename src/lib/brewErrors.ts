/** Map brew stderr / thrown messages to short in-app coaching. */

export interface BrewErrorTip {
  title: string;
  detail: string;
  guidePath?: string;
}

const GUIDE_BASE = "https://brewstore.app/guides";

export function brewErrorTip(message: string): BrewErrorTip | null {
  const text = String(message || "");
  if (!text.trim()) return null;

  if (/xcode|command line tools|CLT|sdk/i.test(text)) {
    return {
      title: "Xcode Command Line Tools",
      detail: "Install or repair CLT, then retry. brew doctor usually mentions this after a macOS upgrade.",
      guidePath: "/brew-doctor-cleanup",
    };
  }

  if (/permission denied|not writable|operation not permitted/i.test(text)) {
    return {
      title: "Permissions on the Homebrew prefix",
      detail: "Do not use sudo brew. Fix ownership of $(brew --prefix), then retry as your user.",
      guidePath: "/brew-install-failures",
    };
  }

  if (/SHA-?256|checksum|hash mismatch/i.test(text)) {
    return {
      title: "Checksum mismatch",
      detail: "The download did not match the formula/cask hash. Retry later, or report a bad upstream asset.",
      guidePath: "/brew-install-failures",
    };
  }

  if (/is unavailable|No available formula|Cask ['`][^'`]+['`] is unavailable|cannot tap/i.test(text)) {
    return {
      title: "Unknown token or missing tap",
      detail: "Add the third-party tap first, then install. Official packages should not need a custom tap.",
      guidePath: "/homebrew-taps",
    };
  }

  if (/must be installed.*first|depends on|dependency/i.test(text) && /pin|pinned/i.test(text)) {
    return {
      title: "Pinned formula blocking a dependency",
      detail: "Unpin the frozen formula, upgrade it on purpose, then retry.",
      guidePath: "/pin-formulae",
    };
  }

  if (/curl:|Failed to download|timeout|Could not resolve host|network/i.test(text)) {
    return {
      title: "Network / download failed",
      detail: "Check connectivity and retry. Vendor-blocked casks may need a manual download step from the log.",
      guidePath: "/brew-install-failures",
    };
  }

  if (/another process|already locked|Resource busy/i.test(text)) {
    return {
      title: "Homebrew is busy",
      detail: "Wait for the other brew job to finish, then retry from Activity.",
    };
  }

  return null;
}

export function brewGuideUrl(guidePath: string): string {
  return `${GUIDE_BASE}${guidePath.startsWith("/") ? guidePath : `/${guidePath}`}`;
}

/** Lines to append to the Activity log when a brew action fails. */
export function failureLogLines(prefix: string, err: unknown): string[] {
  const message = err instanceof Error ? err.message : String(err);
  const tip = brewErrorTip(message);
  const lines = [`✗ ${prefix}: ${message}`];
  if (tip) {
    lines.push(`💡 ${tip.title} — ${tip.detail}`);
    if (tip.guidePath) {
      lines.push(`↗ ${brewGuideUrl(tip.guidePath)}`);
    }
  }
  return lines;
}
