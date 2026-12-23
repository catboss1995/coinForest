import { makeBackup, update, useStore } from '../store';
import { download, today } from '../utils';
import { burst, haptic } from '../fx';

const DAY = 86_400_000;

/** Make a backup file; on phones that can share files, open the share sheet (Google 雲端硬碟, LINE, 傳給自己…). */
export async function saveBackup(from?: Element | null): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const text = makeBackup();
  const name = `coinforest-backup-${today()}.json`;
  haptic(12);
  burst(from ?? null, ['📦', '✨'], 6, 60);
  try {
    const f = new File([text], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [f] })) {
      await navigator.share({ files: [f], title: '金幣森林備份', text: '金幣森林的備份檔，換手機時用「從備份還原」打開它' });
      return 'shared';
    }
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') return 'cancelled';
    /* share not possible: fall back to download */
  }
  download(name, text, 'application/json');
  return 'downloaded';
}

export function backupAge(last: number) {
  if (!last) return '還沒備份過';
  const days = Math.floor((Date.now() - last) / DAY);
  const d = new Date(last);
  const when = `${d.getMonth() + 1}/${d.getDate()}`;
  return days === 0 ? `今天（${when}）備份過` : `上次備份是 ${days} 天前（${when}）`;
}

/** A gentle card on the home screen when the last backup is old. */
export function BackupNudge({ toast }: { toast: (s: string) => void }) {
  const txCount = useStore((s) => s.txs.length);
  const last = useStore((s) => s.settings.lastBackup ?? 0);
  const nag = useStore((s) => s.settings.backupNag ?? 0);
  const now = Date.now();
  if (txCount < 5 || now - last < 14 * DAY || now - nag < 3 * DAY) return null;
  return (
    <section className="card backup-nudge">
      <div>
        <b>📦 {last ? '好一陣子沒備份了' : '幫帳本存一份備份吧'}</b>
        <small className="muted">帳只存在這支手機的瀏覽器裡，清除瀏覽器資料或換手機前，有備份才救得回來。{backupAge(last)}。</small>
      </div>
      <div className="btn-row">
        <button
          className="btn"
          onClick={async (e) => {
            const r = await saveBackup(e.currentTarget);
            if (r !== 'cancelled') toast(r === 'shared' ? '備份檔已分享 📦' : '備份檔已下載 📦');
          }}
        >
          現在備份
        </button>
        <button className="btn ghost" onClick={() => update((s) => { s.settings.backupNag = Date.now(); })}>
          晚點再說
        </button>
      </div>
    </section>
  );
}
