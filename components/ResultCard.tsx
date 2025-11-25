import React from 'react';
import { AnalysisResult } from '../types';
import { Leaf, AlertCircle, CheckCircle2, Trees } from 'lucide-react';

interface ResultCardProps {
  result: AnalysisResult;
}

const ResultCard: React.FC<ResultCardProps> = ({ result }) => {
  const getScoreColor = (percentage: number) => {
    if (percentage < 20) return 'text-red-600';
    if (percentage < 50) return 'text-yellow-600';
    return 'text-green-600';
  };

  const getProgressBarColor = (percentage: number) => {
    if (percentage < 20) return 'bg-red-500';
    if (percentage < 50) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl p-6 border border-slate-100 animate-fade-in mt-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-green-100 rounded-full text-green-700">
          <Leaf size={24} />
        </div>
        <h2 className="text-xl font-bold text-slate-800">Resultados del Análisis</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Percentage Section */}
        <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 flex flex-col items-center justify-center">
          <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">Cobertura Verde</span>
          <div className={`text-5xl font-extrabold ${getScoreColor(result.greenAreaPercentage)}`}>
            {result.greenAreaPercentage}%
          </div>
          <div className="w-full h-3 bg-slate-200 rounded-full mt-4 overflow-hidden">
            <div 
              className={`h-full ${getProgressBarColor(result.greenAreaPercentage)} transition-all duration-1000 ease-out`}
              style={{ width: `${result.greenAreaPercentage}%` }}
            />
          </div>
        </div>

        {/* Details Section */}
        <div className="space-y-4">
          <div>
            <h3 className="flex items-center gap-2 font-semibold text-slate-700 mb-1">
              <Trees size={18} className="text-emerald-600" />
              Tipo de Vegetación
            </h3>
            <p className="text-slate-600 text-sm leading-relaxed">{result.vegetationType}</p>
          </div>
          
          <div>
            <h3 className="flex items-center gap-2 font-semibold text-slate-700 mb-1">
              <AlertCircle size={18} className="text-blue-600" />
              Salud y Estado
            </h3>
            <p className="text-slate-600 text-sm leading-relaxed">{result.healthAssessment}</p>
          </div>

           <div>
            <h3 className="flex items-center gap-2 font-semibold text-slate-700 mb-1">
              <CheckCircle2 size={18} className="text-purple-600" />
              Impacto Urbano
            </h3>
            <p className="text-slate-600 text-sm leading-relaxed">{result.urbanImpact}</p>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div className="mt-8 pt-6 border-t border-slate-100">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">Recomendaciones IA</h3>
        <ul className="space-y-2">
          {result.recommendations.map((rec, index) => (
            <li key={index} className="flex items-start gap-2 text-slate-700 text-sm bg-emerald-50/50 p-2 rounded-lg">
              <span className="bg-emerald-200 text-emerald-800 text-[10px] font-bold px-1.5 py-0.5 rounded-full mt-0.5">
                {index + 1}
              </span>
              {rec}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default ResultCard;
