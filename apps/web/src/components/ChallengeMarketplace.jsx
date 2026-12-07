import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Check, Clock3, Code2, ExternalLink, Filter, Search, X } from 'lucide-react';
import { api } from '../lib/api.js';

const SAVED_KEY = 'devkasauti.savedChallenges.v1';
const STARTED_KEY = 'devkasauti.startedChallenges.v1';

function readIds(key) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function writeIds(key, ids) {
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
    return true;
  } catch {
    return false;
  }
}

function difficultyClass(value) {
  return value.toLowerCase();
}

export default function ChallengeMarketplace({ onApiStatus }) {
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [skill, setSkill] = useState('');
  const [sort, setSort] = useState('recommended');
  const [showSaved, setShowSaved] = useState(false);
  const [items, setItems] = useState([]);
  const [facets, setFacets] = useState({ difficulties: [], skills: [] });
  const [savedIds, setSavedIds] = useState(() => readIds(SAVED_KEY));
  const [startedIds, setStartedIds] = useState(() => readIds(STARTED_KEY));
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/challenges', {
          params: { q: query, difficulty, skill, sort },
          signal: controller.signal,
        });
        setItems(data.data.items);
        setFacets(data.data.facets);
        onApiStatus?.('connected');
      } catch (requestError) {
        if (requestError.code !== 'ERR_CANCELED') {
          if (!requestError.response) onApiStatus?.('unavailable');
          setError(requestError.response?.data?.error?.message ?? 'Challenges load nahi ho paye. API connection check karke retry karein.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, query ? 220 : 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, difficulty, skill, sort, reloadKey, onApiStatus]);

  useEffect(() => {
    if (!selected) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [selected]);

  const visibleItems = useMemo(
    () => (showSaved ? items.filter(({ id }) => savedIds.includes(id)) : items),
    [items, savedIds, showSaved],
  );

  function toggleSaved(challenge) {
    const isSaved = savedIds.includes(challenge.id);
    const next = isSaved ? savedIds.filter((id) => id !== challenge.id) : [...savedIds, challenge.id];
    setSavedIds(next);
    const persisted = writeIds(SAVED_KEY, next);
    setNotice(persisted
      ? (isSaved ? 'Challenge saved list se hata diya.' : 'Challenge aapki saved list mein add ho gaya.')
      : 'Saved list is browser session only because local storage is unavailable.');
  }

  function startChallenge(challenge) {
    if (!startedIds.includes(challenge.id)) {
      const next = [...startedIds, challenge.id];
      setStartedIds(next);
      const persisted = writeIds(STARTED_KEY, next);
      setNotice(persisted
        ? `“${challenge.title}” started. Progress is stored in this browser on this device.`
        : `“${challenge.title}” started for this session. Browser storage is unavailable.`);
    } else {
      setNotice(`“${challenge.title}” is already started in this browser.`);
    }
    setSelected(null);
  }

  async function openDetails(slug) {
    setSelected({ loading: true });
    setError('');
    try {
      const { data } = await api.get(`/challenges/${encodeURIComponent(slug)}`);
      setSelected(data.data);
    } catch (requestError) {
      setSelected(null);
      setError(requestError.response?.data?.error?.message ?? 'Challenge details load nahi ho paye.');
    }
  }

  const activeFilterCount = [difficulty, skill].filter(Boolean).length;

  return (
    <section className="market-section page-width" id="challenges" aria-labelledby="challenges-title">
      <div className="market-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> CHALLENGE MARKETPLACE</div>
          <h2 id="challenges-title">Choose work worth <span>showing.</span></h2>
          <p>Browse the sample briefs, check their requirements, and track what you want to try.</p>
        </div>
        <button className={`saved-toggle${showSaved ? ' is-active' : ''}`} type="button" onClick={() => setShowSaved((value) => !value)} aria-pressed={showSaved}>
          <Bookmark size={15} fill={showSaved ? 'currentColor' : 'none'} /> Saved <span>{savedIds.length}</span>
        </button>
      </div>

      <div className="market-toolbar" role="search">
        <label className="challenge-search"><Search size={16} aria-hidden="true" /><span className="sr-only">Search challenges</span><input value={query} onChange={(event) => setQuery(event.target.value)} maxLength={80} placeholder="Search challenge or skill" /></label>
        <label className="filter-control"><Filter size={14} aria-hidden="true" /><span className="sr-only">Filter by difficulty</span><select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option value="">All difficulties</option>{facets.difficulties.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label className="filter-control skill-filter"><Code2 size={14} aria-hidden="true" /><span className="sr-only">Filter by skill</span><select value={skill} onChange={(event) => setSkill(event.target.value)}><option value="">All skills</option>{facets.skills.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label className="filter-control sort-control"><span className="sr-only">Sort challenges</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="recommended">Recommended</option><option value="title-asc">Title A–Z</option><option value="effort-asc">Shortest effort</option><option value="effort-desc">Longest effort</option></select></label>
        <span className="filter-count">{activeFilterCount ? `${activeFilterCount} filter${activeFilterCount > 1 ? 's' : ''}` : `${items.length} briefs`}</span>
      </div>

      <div className="sample-notice"><span>Sample data</span> These briefs are examples. No challenge submission or account is created in this preview.</div>
      {notice && <div className="market-feedback" role="status"><Check size={14} /> {notice}<button type="button" aria-label="Dismiss notification" onClick={() => setNotice('')}><X size={14} /></button></div>}
      {error && <div className="market-error" role="alert">{error}<button type="button" onClick={() => setReloadKey((value) => value + 1)}>Retry</button></div>}
      {loading ? <div className="market-loading" role="status">Loading challenges…</div> : visibleItems.length ? (
        <div className="challenge-grid">
          {visibleItems.map((challenge) => {
            const isSaved = savedIds.includes(challenge.id);
            const isStarted = startedIds.includes(challenge.id);
            return (
              <article className="challenge-card" key={challenge.id}>
                <div className="challenge-card-top"><span className={`difficulty-badge ${difficultyClass(challenge.difficulty)}`}>{challenge.difficulty}</span><span className="challenge-sample">Sample</span><button className="icon-button" type="button" onClick={() => toggleSaved(challenge)} aria-pressed={isSaved} aria-label={isSaved ? `Unsave ${challenge.title}` : `Save ${challenge.title}`}><Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} /></button></div>
                <button className="challenge-title" type="button" onClick={() => void openDetails(challenge.slug)}>{challenge.title}</button>
                <p>{challenge.summary}</p>
                <div className="skill-chips">{challenge.skills.slice(0, 4).map((value) => <span key={value}>{value}</span>)}</div>
                <div className="challenge-meta"><span><Clock3 size={14} /> ~{challenge.effortHours} hours</span><span>{challenge.requirements.length} requirements</span></div>
                <div className="challenge-actions"><button className="details-button" type="button" onClick={() => void openDetails(challenge.slug)}>View brief <ExternalLink size={14} /></button><button className="start-button" type="button" onClick={() => startChallenge(challenge)}>{isStarted ? <><Check size={14} /> Started</> : 'Start challenge'}</button></div>
              </article>
            );
          })}
        </div>
      ) : <div className="market-empty"><Search size={19} /><h3>{showSaved ? 'No saved matches' : 'No challenges found'}</h3><p>{showSaved ? 'Save a brief to find it here.' : 'Try a different search or clear one of the filters.'}</p><button type="button" onClick={() => { setQuery(''); setDifficulty(''); setSkill(''); setShowSaved(false); }}>Clear filters</button></div>}

      {selected && <div className="detail-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}><section className="challenge-detail" role="dialog" aria-modal="true" aria-labelledby="detail-title"><button className="detail-close" type="button" onClick={() => setSelected(null)} aria-label="Close challenge details"><X size={18} /></button>{selected.loading ? <div className="market-loading">Loading brief…</div> : <><span className={`difficulty-badge ${difficultyClass(selected.difficulty)}`}>{selected.difficulty}</span><span className="detail-sample">SAMPLE BRIEF</span><h2 id="detail-title">{selected.title}</h2><p className="detail-description">{selected.description}</p><div className="skill-chips">{selected.skills.map((value) => <span key={value}>{value}</span>)}</div><div className="detail-columns"><div><h3>Requirements</h3><ul>{selected.requirements.map((value) => <li key={value}>{value}</li>)}</ul><h3>Acceptance checklist</h3><ul>{selected.acceptanceCriteria.map((value) => <li key={value}>{value}</li>)}</ul></div><div><h3>Starter instructions</h3><p>{selected.starterInstructions}</p><h3>Deliverables</h3><ul>{selected.deliverables.map((value) => <li key={value}>{value}</li>)}</ul><div className="detail-effort"><Clock3 size={15} /> Estimated effort: about {selected.effortHours} hours</div></div></div><div className="detail-footer"><span>Starting tracks this brief in this browser only.</span><button className="start-button" type="button" onClick={() => startChallenge(selected)}>{startedIds.includes(selected.id) ? 'Started' : 'Start challenge'}</button></div></>}</section></div>}
    </section>
  );
}
