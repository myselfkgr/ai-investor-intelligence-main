import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Rocket } from 'lucide-react';

const parseItems = (items) => {
  if (!items) return [];
  if (Array.isArray(items)) return items;
  if (typeof items === 'string') {
    try {
      const parsed = JSON.parse(items);
      if (Array.isArray(parsed)) return parsed;
      return [items];
    } catch {
      return [items];
    }
  }
  return [];
};

const RiskAndGrowth = ({ allData = [], companies = [] }) => {
  const uniqueCompanies = Array.from(new Set(companies.map(c => c[0])));
  
  const [selectedCompany, setSelectedCompany] = useState(uniqueCompanies[0] || '');
  const [selectedYear, setSelectedYear] = useState('');

  useEffect(() => {
    if (selectedCompany) {
      const yearsForCompany = companies
        .filter(c => c[0] === selectedCompany)
        .map(c => c[1]);
      setSelectedYear(yearsForCompany[0] || '');
    }
  }, [selectedCompany, companies]);

  // If uniqueCompanies changes and selectedCompany is not in it, reset
  useEffect(() => {
    if (uniqueCompanies.length > 0 && !uniqueCompanies.includes(selectedCompany)) {
      setSelectedCompany(uniqueCompanies[0]);
    }
  }, [uniqueCompanies, selectedCompany]);

  const selectedData = allData.find(
    d => d.company === selectedCompany && String(d.year) === String(selectedYear)
  );

  const riskFactors = parseItems(selectedData?.risk_factors);
  const growthDrivers = parseItems(selectedData?.growth_drivers);

  return (
    <div className="w-full mt-6">
      <div className="flex gap-4 mb-4">
        <select
          value={selectedCompany}
          onChange={(e) => setSelectedCompany(e.target.value)}
          className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-cyan-500/50"
        >
          {uniqueCompanies.map(c => (
            <option key={c} value={c} className="bg-slate-900">{c}</option>
          ))}
        </select>
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-cyan-500/50"
          disabled={!selectedCompany}
        >
          {companies
            .filter(c => c[0] === selectedCompany)
            .map(c => (
              <option key={`${c[0]}-${c[1]}`} value={c[1]} className="bg-slate-900">{c[1]}</option>
            ))}
        </select>
      </div>

      {!selectedData ? (
        <div className="bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6 text-center text-slate-400">
          No data available for this selection.
        </div>
      ) : (
        <div className="flex flex-col md:flex-row gap-4">
          {/* Risk Factors */}
          <div className="flex-1 bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <div className="bg-rose-500/10 rounded-lg p-1.5 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
              </div>
              <h3 className="text-sm font-semibold text-rose-400">Risk Factors</h3>
            </div>
            
            {riskFactors.length > 0 ? (
              <div className="flex flex-wrap gap-2 mt-4">
                {riskFactors.map((risk, index) => (
                  <motion.div
                    key={`risk-${index}`}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className="flex items-center gap-1.5 bg-rose-500/10 border border-rose-500/20 rounded-full px-4 py-2 text-sm text-rose-300"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{risk}</span>
                  </motion.div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">No risk factors listed.</p>
            )}
          </div>

          {/* Growth Drivers */}
          <div className="flex-1 bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-500/10 rounded-lg p-1.5 flex items-center justify-center">
                <Rocket className="w-5 h-5 text-emerald-400" />
              </div>
              <h3 className="text-sm font-semibold text-emerald-400">Growth Drivers</h3>
            </div>
            
            {growthDrivers.length > 0 ? (
              <div className="flex flex-wrap gap-2 mt-4">
                {growthDrivers.map((driver, index) => (
                  <motion.div
                    key={`driver-${index}`}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-4 py-2 text-sm text-emerald-300"
                  >
                    <Rocket className="w-3.5 h-3.5 shrink-0" />
                    <span>{driver}</span>
                  </motion.div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">No growth drivers listed.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default RiskAndGrowth;
