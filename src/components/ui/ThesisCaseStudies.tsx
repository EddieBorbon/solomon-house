'use client';

import { useState } from 'react';
import {
  THESIS_CASE_STUDIES,
  THESIS_CORPUS_SUMMARY,
  THESIS_SOURCE_NOTE,
} from '../../lib/thesis/thesisCaseStudies';

const ACCENT: Record<number, string> = {
  1: 'text-rose-300 border-rose-500/40',
  2: 'text-emerald-300 border-emerald-500/40',
  3: 'text-violet-300 border-violet-500/40',
};

/**
 * Los tres casos de estudio tal como los reporta la tesis, con su fuente.
 * `compact` muestra solo la tabla (para paneles estrechos).
 */
export function ThesisCaseStudies({ compact = false }: { compact?: boolean }) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="bg-white/5 p-2 rounded-lg space-y-2 text-[10px]">
      <div>
        <p className="text-gray-200 font-bold text-[11px]">
          Casos de estudio de la tesis · {THESIS_CORPUS_SUMMARY.period}
        </p>
        <p className="text-gray-400 leading-snug">
          {THESIS_CORPUS_SUMMARY.activeParticipants} participantes activos ·{' '}
          {THESIS_CORPUS_SUMMARY.writtenSurveys} encuestas ·{' '}
          {THESIS_CORPUS_SUMMARY.videoInterviews} entrevistas en video
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="text-gray-400 border-b border-white/10">
              <th className="py-1">Obra</th>
              <th>Sede</th>
              <th>Fecha</th>
              <th>Part.</th>
              <th>Min</th>
            </tr>
          </thead>
          <tbody>
            {THESIS_CASE_STUDIES.map((c) => (
              <tr key={c.id} className="border-b border-white/5 align-top">
                <td className={`py-1 font-semibold ${ACCENT[c.caseNumber].split(' ')[0]}`}>
                  {c.work}
                  <span className="block font-normal text-gray-500">{c.aesthetic}</span>
                </td>
                <td className="text-gray-300 pr-1">{c.venue}</td>
                <td className="text-gray-400 pr-1">{c.date}</td>
                <td className="text-gray-300">{c.participants}</td>
                <td className="text-gray-300">{c.durationMinutes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!compact && (
        <div className="space-y-1.5">
          {THESIS_CASE_STUDIES.map((c) => {
            const open = openId === c.id;
            return (
              <div key={c.id} className={`border rounded-md ${ACCENT[c.caseNumber].split(' ')[1]}`}>
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : c.id)}
                  className="w-full flex justify-between items-center px-2 py-1.5 text-left"
                >
                  <span className={`font-semibold ${ACCENT[c.caseNumber].split(' ')[0]}`}>
                    Caso {c.caseNumber} · {c.work}
                  </span>
                  <span className="text-gray-400">{open ? '▾' : '▸'} fases</span>
                </button>
                {open && (
                  <div className="px-2 pb-2 space-y-1">
                    <p className="text-gray-400">{c.modality} · {c.network}</p>
                    {c.phases.map((ph) => (
                      <p key={ph.name} className="text-gray-300 leading-snug">
                        <span className="text-gray-500">min {ph.minutes} · </span>
                        <span className="font-semibold">{ph.name}:</span> {ph.summary}
                      </p>
                    ))}
                    {c.emergentRoles.length > 0 && (
                      <p className="text-gray-400">Roles observados: {c.emergentRoles.join('; ')}</p>
                    )}
                    <p className="text-gray-500 italic">{c.source}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className="text-gray-500 italic leading-snug">{THESIS_SOURCE_NOTE}</p>
    </div>
  );
}

export default ThesisCaseStudies;
