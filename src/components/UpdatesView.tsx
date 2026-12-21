import { Package } from "lucide-react";
import type { AppUpdateInfo, BrewFreshness, BrewPackage } from "../types";
import { PackageIcon } from "./PackageIcon";
import { VerifiedName } from "./VerifiedName";
import { formatAge } from "../lib/format";
import { isOfficialCurrent } from "../lib/trust";
import { BeerMeter } from "./BeerMeter";
import { progressFor, type JobProgress } from "../lib/brewProgress";

interface Props {
  packages: BrewPackage[];
  pinnedIds: Set<string>;
  busyId: string | null;
  updatingIds: Set<string>;
  dismissingIds: Set<string>;
  updatingAll: boolean;
  freshness: BrewFreshness | null;
  updatingBrew: boolean;
  brewUpdateQueued?: boolean;
  appVersion: string;
  appUpdate: AppUpdateInfo | null;
  checkingAppUpdate: boolean;
  applyingAppUpdate?: boolean;
  jobProgress?: JobProgress;
  onOpen: (pkg: BrewPackage) => void;
  onUpdate: (pkg: BrewPackage) => void;
  onUpdateAll: () => void;
  onBrewUpdate: () => void;
  onApplyAppUpdate: (update: AppUpdateInfo) => void;
}

export function UpdatesView({
  packages,
  pinnedIds,
  busyId,
  updatingIds,
  dismissingIds,
  updatingAll,
  freshness,
  updatingBrew,
  brewUpdateQueued,
  appVersion,
  appUpdate,
  checkingAppUpdate,
  applyingAppUpdate,
  jobProgress,
  onOpen,
  onUpdate,
  onUpdateAll,
  onBrewUpdate,
  onApplyAppUpdate,
}: Props) {
  const pending = packages.filter((p) => !dismissingIds.has(`${p.type}:${p.id}`));
  const pinnedPending = pending.filter(
    (p) => p.type === "formula" && pinnedIds.has(p.id),
  );
  const upgradable = pending.filter(
    (p) => !(p.type === "formula" && pinnedIds.has(p.id)),
  );
  const allBusy = updatingAll || busyId === "__all__";
  const currentVersion = appUpdate?.currentVersion || appVersion;
  const appUpdateAvailable = Boolean(appUpdate?.updateAvailable);
  const latestVersion = appUpdate?.latestVersion;
  const brewStale = Boolean(freshness?.stale) && !updatingBrew;

  let appStatus = `Version ${currentVersion}`;
  if (checkingAppUpdate && !appUpdateAvailable) {
    appStatus = "Checking for updates…";
  } else if (applyingAppUpdate) {
    appStatus = `Installing ${latestVersion || "update"}…`;
  } else if (appUpdateAvailable) {
    appStatus = `Version ${latestVersion} is available — you have ${currentVersion}`;
  }

  let brewStatus = `Last updated ${formatAge(freshness?.ageMs)}`;
  if (updatingBrew) {
    brewStatus = brewUpdateQueued
      ? "Waiting for the current Homebrew job to finish…"
      : "Fetching taps — live output is in Activity.";
  } else if (freshness?.stale) {
    brewStatus = `Formulae look stale (${formatAge(freshness.ageMs)}). Update before trusting outdated lists.`;
  }

  return (
    <section className="page updates-page">
      <header className="page-header">
        <h1>Updates</h1>
        <p>BrewStore, Homebrew, then installed packages</p>
      </header>

      <section className="update-sources glass-card" aria-label="BrewStore and Homebrew">
        <div className={`update-source-row ${appUpdateAvailable ? "available" : ""}`}>
          <div className="update-source-main">
            <div className="update-source-icon" aria-hidden>
              <img src="./icon.png" alt="" width={40} height={40} />
            </div>
            <div className="update-source-copy">
              <h3>BrewStore</h3>
              <p>{appStatus}</p>
            </div>
          </div>
          <div className="update-source-action">
            {applyingAppUpdate ? (
              <BeerMeter
                size="sm"
                label="Installing"
                value={progressFor(jobProgress ?? null, "app-update")}
              />
            ) : appUpdateAvailable && appUpdate ? (
              <button
                type="button"
                className="btn primary"
                onClick={() => onApplyAppUpdate(appUpdate)}
              >
                Update
              </button>
            ) : checkingAppUpdate ? (
              <span className="update-source-idle">Checking…</span>
            ) : (
              <span className="update-source-idle ok">Up to date</span>
            )}
          </div>
        </div>

        <div className={`update-source-row ${brewStale ? "stale" : ""}`}>
          <div className="update-source-main">
            <div className="update-source-icon mark" aria-hidden>
              <Package size={18} strokeWidth={2.2} />
            </div>
            <div className="update-source-copy">
              <h3>Homebrew</h3>
              <p>{brewStatus}</p>
            </div>
          </div>
          <div className="update-source-action">
            {updatingBrew ? (
              <BeerMeter
                size="sm"
                label={brewUpdateQueued ? "Waiting" : "Updating"}
                value={
                  brewUpdateQueued
                    ? undefined
                    : progressFor(jobProgress ?? null, "brew-update")
                }
              />
            ) : (
              <button
                type="button"
                className={`btn ${brewStale ? "primary" : "soft"}`}
                disabled={allBusy || applyingAppUpdate}
                onClick={onBrewUpdate}
              >
                Update Homebrew
              </button>
            )}
          </div>
        </div>
      </section>

      {brewStale && (
        <div className="coach-banner glass-card" role="status">
          <p>
            <strong>Update Homebrew first.</strong> Outdated lists can look empty
            or wrong when taps are stale. Then run Update All.
          </p>
          <button
            type="button"
            className="btn soft"
            disabled={updatingBrew || allBusy || applyingAppUpdate}
            onClick={onBrewUpdate}
          >
            Update Homebrew now
          </button>
        </div>
      )}

      <header className="section-head row">
        <div>
          <h2>Packages</h2>
          <p>
            {pending.length === 0
              ? "All packages are up to date"
              : `${upgradable.length} updatable` +
                (pinnedPending.length
                  ? ` · ${pinnedPending.length} pinned (skipped by Update All)`
                  : "")}
          </p>
        </div>
        {upgradable.length > 0 &&
          (allBusy ? (
            <BeerMeter
              size="sm"
              label="Updating all"
              value={progressFor(jobProgress ?? null, "upgrade-all")}
            />
          ) : (
            <button
              type="button"
              className="btn primary"
              disabled={updatingIds.size > 0 || updatingBrew || applyingAppUpdate}
              onClick={onUpdateAll}
              title={
                brewStale
                  ? "Homebrew looks stale — you will be asked to confirm"
                  : undefined
              }
            >
              Update All
            </button>
          ))}
      </header>

      {pending.length === 0 ? (
        <div className="empty glass-card">
          <p>You’re all set — nothing left to update.</p>
        </div>
      ) : (
        <div className="updates-list">
          {packages.map((pkg) => {
            const key = `${pkg.type}:${pkg.id}`;
            const pinned = pkg.type === "formula" && pinnedIds.has(pkg.id);
            const isUpdating = updatingIds.has(key) || (allBusy && !dismissingIds.has(key) && !pinned);
            const isDismissing = dismissingIds.has(key);
            const official = isOfficialCurrent(pkg);

            return (
              <article
                key={key}
                className={`update-row glass-card ${isDismissing ? "dismissing" : ""} ${isUpdating ? "updating" : ""} ${pinned ? "pinned-row" : ""}`}
              >
                <button
                  type="button"
                  className="update-row-main"
                  onClick={() => onOpen(pkg)}
                >
                  <PackageIcon pkg={pkg} />
                  <div className="pkg-meta">
                    <VerifiedName name={pkg.name} official={official} />
                    <p>{pkg.desc || "Homebrew package"}</p>
                    <div className="pkg-tags">
                      <span className="tag">{pkg.type}</span>
                      {official && <span className="tag official">Official</span>}
                      {pinned && <span className="tag soft">Pinned — skipped</span>}
                      {!pinned && isUpdating && <span className="tag soft">Updating…</span>}
                      {!pinned && !isUpdating && (
                        <span className="tag soft">Update available</span>
                      )}
                    </div>
                  </div>
                </button>

                <div className="update-row-action">
                  {pinned ? (
                    <button
                      type="button"
                      className="btn soft"
                      onClick={() => onOpen(pkg)}
                      title="Unpin from package details to allow upgrades"
                    >
                      Pinned
                    </button>
                  ) : isUpdating ? (
                    <BeerMeter
                      size="sm"
                      label="Updating"
                      value={progressFor(
                        jobProgress ?? null,
                        key,
                        pkg.id,
                        allBusy ? "upgrade-all" : undefined,
                      )}
                    />
                  ) : (
                    <button
                      type="button"
                      className="btn primary"
                      disabled={updatingIds.size > 0 || allBusy}
                      onClick={() => onUpdate(pkg)}
                    >
                      Update
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
