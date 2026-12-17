import React from 'react';
import { motion } from 'framer-motion';
import { DollarSign, TrendingUp, Activity, Banknote, Landmark, Scale, BarChart3 } from 'lucide-react';

const parseNumeric = (val) => {
  if (val === null || val === undefined || val === '' || val === 'None' || val === 'null') return null;
  const num = typeof val === 'string' ? Number(val.replace(/[^0-9.\-]/g, '')) : Number(val);
  return isNaN(num) ? null : num;
};

const formatCurrency = (val) => {
  const num = parseNumeric(val);
  if (num === null) return { text: 'N/A', color: 'text-slate-500' };
  const isNegative = num < 0;
  const absVal = Math.abs(num);
  let formatted = '';
  
  if (absVal >= 1e9) formatted = `$${(absVal / 1e9).toFixed(2)}B`;
  else if (absVal >= 1e6) formatted = `$${(absVal / 1e6).toFixed(2)}M`;
  else if (absVal >= 1e3) formatted = `$${(absVal / 1e3).toFixed(2)}K`;
  else formatted = `$${absVal.toFixed(0)}`;

  if (isNegative) {
    return { text: `(${formatted})`, color: 'text-red-400' };
  }
  return { text: formatted, color: 'text-white' };
};

const metricsConfig = [
  { key: 'revenue', title: 'Revenue', icon: DollarSign },
  { key: 'net_income', title: 'Net Income', icon: TrendingUp },
  { key: 'operating_income', title: 'Operating Income', icon: Activity },
  { key: 'cash_flow', title: 'Cash Flow', icon: Banknote },
  { key: 'total_assets', title: 'Total Assets', icon: Landmark },
  { key: 'total_liabilities', title: 'Total Liabilities', icon: Scale },
];

const FinancialMetrics = ({ allData = [] }) => {
  if (!allData || allData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl">
        <BarChart3 className="w-12 h-12 text-slate-500 mb-4" />
        <p className="text-slate-400 text-center">No financial data available. Upload a report to get started.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
      {metricsConfig.map((metric, i) => {
        const Icon = metric.icon;
        const maxVal = Math.max(...allData.map(d => Math.abs(parseNumeric(d[metric.key]) || 0)), 1);

        return (
          <motion.div
            key={metric.key}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: i * 0.1 }}
            className="bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl p-5"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                <Icon className="w-5 h-5 text-cyan-400" />
              </div>
              <h3 className="text-sm font-semibold text-white">{metric.title}</h3>
            </div>
            
            <div className="flex flex-col gap-3 mt-3">
              {allData.map((data, index) => {
                const value = data[metric.key];
                const { text, color } = formatCurrency(value);
                const numValue = parseNumeric(value);
                const absValue = Math.abs(numValue || 0);
                const percentage = maxVal === 0 ? 0 : (absValue / maxVal) * 100;

                return (
                  <div key={`${data.company}-${data.year}-${index}`} className="mt-1">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs text-slate-400">{data.company} • {data.year}</span>
                      <span className={`text-sm font-semibold ${color}`}>{text}</span>
                    </div>
                    <div className="h-2 bg-white/5 rounded-full overflow-hidden mt-1">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 1, ease: 'easeOut', delay: index * 0.1 }}
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 shadow-[0_0_15px_rgba(6,182,212,0.5)]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};

export default FinancialMetrics;
