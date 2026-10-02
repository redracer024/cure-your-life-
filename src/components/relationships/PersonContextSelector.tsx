import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { resolveListOwner } from '../../lib/storage/ownerScopedStorage';
import { createPersonContext, listPersonContexts, RELATIONSHIP_TYPES, type BodySignalPersonContext, type RelationshipType } from '../../lib/relationships/personContext';

const RELATIONSHIP_LABELS: Record<RelationshipType, string> = {
  dating: 'Dating', partner: 'Partner', spouse: 'Spouse', situationship: 'Situationship',
  'long-distance': 'Long-distance', ex: 'Ex', friend: 'Friend', family: 'Family', coworker: 'Coworker', other: 'Other',
};

export interface PersonContextSelection {
  personId?: string;
  relationshipType?: RelationshipType;
}

interface PersonContextSelectorProps {
  onChange: (selection: PersonContextSelection) => void;
  allowHypothetical?: boolean;
  initialPersonId?: string;
}

export function PersonContextSelector({ onChange, allowHypothetical = true, initialPersonId }: PersonContextSelectorProps) {
  const auth = useAuth();
  const owner = resolveListOwner(auth.authResolved, auth.authUser);
  const [people, setPeople] = useState<BodySignalPersonContext[]>([]);
  const [selectedPersonId, setSelectedPersonId] = useState(initialPersonId ?? '');
  const [relationshipType, setRelationshipType] = useState<RelationshipType | ''>('');
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [createType, setCreateType] = useState<RelationshipType>('partner');
  const [status, setStatus] = useState('');

  useEffect(() => {
    setSelectedPersonId(initialPersonId ?? '');
  }, [initialPersonId]);

  useEffect(() => {
    if (!owner) return;
    const result = listPersonContexts(owner);
    setPeople(result.status === 'ok' ? result.value : []);
  }, [auth.authResolved, owner]);

  const selected = people.find((person) => person.id === selectedPersonId);
  useEffect(() => {
    onChange({ ...(selected ? { personId: selected.id, relationshipType: selected.relationshipType } : relationshipType ? { relationshipType } : {}) });
  }, [selectedPersonId, relationshipType, people, onChange]);

  const createPerson = () => {
    if (!owner) return;
    const result = createPersonContext(owner, { displayName: name, relationshipType: createType });
    if (result.status !== 'ok') { setStatus('Could not save this person context in this browser.'); return; }
    setPeople((current) => [result.value, ...current]);
    setSelectedPersonId(result.value.id);
    setRelationshipType('');
    setName('');
    setCreating(false);
    setStatus('Person context saved on this device.');
  };

  return (
    <fieldset className="space-y-3 rounded-xl border border-white/10 p-4">
      <legend className="px-1 text-xs font-semibold text-slate-200">Relationship context <span className="font-normal text-slate-500">(optional)</span></legend>
      <label className="block space-y-1 text-xs text-slate-400">
        <span>Saved person</span>
        <select value={selectedPersonId} onChange={(event) => setSelectedPersonId(event.target.value)} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
          <option value="">{allowHypothetical ? 'No person / hypothetical' : 'Choose a person'}</option>
          {people.map((person) => <option key={person.id} value={person.id}>{person.displayName} · {RELATIONSHIP_LABELS[person.relationshipType]}</option>)}
        </select>
      </label>
      {!selected && <label className="block space-y-1 text-xs text-slate-400"><span>Relationship type</span><select value={relationshipType} onChange={(event) => setRelationshipType(event.target.value as RelationshipType | '')} className="min-h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"><option value="">Not specified</option>{RELATIONSHIP_TYPES.map((type) => <option key={type} value={type}>{RELATIONSHIP_LABELS[type]}</option>)}</select></label>}
      {!creating ? <button type="button" onClick={() => setCreating(true)} className="min-h-11 rounded-lg border border-white/10 px-3 text-xs text-cyan-200 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">Add a saved person</button> : <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <label className="sr-only" htmlFor="new-person-context-name">Name or private label</label><input id="new-person-context-name" maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Name or private label" className="min-h-11 min-w-0 rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-white" />
        <label className="sr-only" htmlFor="new-person-context-type">Relationship type</label><select id="new-person-context-type" value={createType} onChange={(event) => setCreateType(event.target.value as RelationshipType)} className="min-h-11 rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-white">{RELATIONSHIP_TYPES.map((type) => <option key={type} value={type}>{RELATIONSHIP_LABELS[type]}</option>)}</select>
        <button type="button" disabled={!name.trim()} onClick={createPerson} className="min-h-11 rounded-lg bg-cyan-700 px-4 text-xs font-bold text-white disabled:opacity-40">Save person</button>
      </div>}
      <p className="text-[11px] leading-relaxed text-slate-500">Saved people stay in this browser and are private labels, not accounts. You can continue without naming anyone.</p>
      {status && <p role="status" className="text-xs text-slate-300">{status}</p>}
    </fieldset>
  );
}
