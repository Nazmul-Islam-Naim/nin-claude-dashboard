import { useState } from 'react'
import { ActiveBadge } from './Badge.jsx'
import OpenButton, { iconBtn } from './OpenButton.jsx'
import ReqSummary from './ReqSummary.jsx'
import ServicesModal from './ServicesModal.jsx'
import { projectHref, relTime, repoLabel, runningServices, safeRepoUrl, safeSheetUrl, serviceUrl } from '../lib.js'

const serversBtn = 'inline-flex items-center gap-2 rounded-[10px] bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-px hover:shadow-lg active:scale-[.97] motion-reduce:transform-none motion-reduce:transition-none sm:py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

export default function ProjectCard({ p, canOpen }) {
  const [open, setOpen] = useState(false)
  const sheet = safeSheetUrl(p.requirements?.sheetUrl)
  const repo = safeRepoUrl(p.repoUrl)
  const running = runningServices(p)
  const showServers = canOpen === true && p.services?.length > 0
  return (
    <div className="relative flex h-full flex-col rounded-card border border-line bg-panel p-5 shadow-card transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md focus-within:ring-2 focus-within:ring-primary">
      <h3 className="mb-1 flex items-center justify-between gap-2 text-base font-semibold">
        <a
          href={projectHref(p.name)}
          className="min-w-0 truncate outline-none after:absolute after:inset-0 after:content-['']"
        >
          {p.name}
        </a>
        <ActiveBadge active={p.active} />
      </h3>
      <p className="mb-4 text-muted">Last session {relTime(p.lastActivity)} · {p.sessions} sessions</p>
      <ReqSummary req={p.requirements} />
      {(sheet || repo || canOpen) && (
        <div className="pointer-events-none relative z-10 mt-auto *:pointer-events-auto">
          {running.length > 0 && (
            <p className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="inline-flex items-center gap-1.5 font-semibold"><span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />{running.length} running</span>
              {running.map((s) => serviceUrl(s.port) && (
                <a key={s.key} href={serviceUrl(s.port)} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">localhost:{s.port} ↗</a>
              ))}
            </p>
          )}
          <div className="flex items-center gap-2 border-t border-line pt-4">
            {showServers && (
              <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`Servers (${p.name})`} className={serversBtn}>
                {running.length > 0
                  ? <span className="h-2 w-2 rounded-full border-[1.5px] border-white bg-success" aria-hidden="true" />
                  : <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="3" width="12" height="4" rx="1" /><rect x="2" y="9" width="12" height="4" rx="1" /></svg>}
                Servers{running.length > 0 && ` · ${running.length}`}
              </button>
            )}
            <span className="ml-auto flex items-center gap-2">
              {canOpen === true && <OpenButton project={p.name} icon title="Open in VS Code" />}
              {repo && (
                <a
                  href={repo} target="_blank" rel="noopener noreferrer"
                  aria-label={`Open on ${repoLabel(repo)} (${p.name})`} title={repoLabel(repo)} className={iconBtn}
                >
                  <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" /></svg>
                </a>
              )}
              {sheet && (
                <a
                  href={sheet} target="_blank" rel="noopener noreferrer"
                  aria-label={`Open Google Sheet (${p.name})`} title="Google Sheet" className={iconBtn}
                >
                  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2.5" y="2" width="11" height="12" rx="1.5" /><path d="M2.5 6h11M2.5 10h11M7 6v8" /></svg>
                </a>
              )}
            </span>
          </div>
        </div>
      )}
      {open && <ServicesModal p={p} onClose={() => setOpen(false)} />}
    </div>
  )
}
