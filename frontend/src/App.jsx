import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Loader2 } from 'lucide-react';
import IngestBox from './components/IngestBox';
import ChatBot from './components/ChatBot';
import FinancialMetrics from './components/FinancialMetrics';
import RiskAndGrowth from './components/RiskAndGrowth';
import { listAllCompanies, getCompanyDetails } from './services/api';

function App() {
  const [companies, setCompanies] = useState([]);
  const [allData, setAllData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    try {
      const listRes = await listAllCompanies();
      const companyList = listRes.data || [];
      setCompanies(companyList);

      if (companyList.length === 0) {
        setAllData([]);
        setLoading(false);
        return;
      }

      const detailPromises = companyList.map(([company, year]) =>
        getCompanyDetails(company, year)
          .then((res) => {
            const rows = res.data;
            if (Array.isArray(rows) && rows.length > 0) {
              const row = rows[0];
              return {
                company: row[1] || company,
                year: row[2] || year,
                revenue: row[3],
                net_income: row[4],
                operating_income: row[5],
                cash_flow: row[6],
                total_assets: row[7],
                total_liabilities: row[8],
                risk_factors: row[9],
                growth_drivers: row[10],
              };
            }
            return null;
          })
          .catch(() => null)
      );

      const results = await Promise.all(detailPromises);
      setAllData(results.filter(Boolean));
    } catch (err) {
      console.error('Failed to load data:', err);
      setAllData([]);
      setCompanies([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData, refreshKey]);

  const handleIngestSuccess = () => {
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="mesh-gradient min-h-screen h-screen flex flex-col overflow-hidden">
      {/* Header */}
      <header className="shrink-0 px-6 py-4 flex items-center gap-3 border-b border-white/5">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
          <Activity className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white tracking-tight">
            AI Investor Intelligence
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            Financial Analytics Dashboard
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-lg shadow-emerald-400/50 animate-pulse" />
          <span className="text-xs text-slate-500 font-medium">System Online</span>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <aside className="w-[340px] min-w-[300px] shrink-0 flex flex-col gap-4 p-4 overflow-y-auto border-r border-white/5">
          <IngestBox onIngestSuccess={handleIngestSuccess} />
          <ChatBot companies={companies} hasData={companies.length > 0} />
        </aside>

        {/* Main Dashboard */}
        <main className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loader"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center h-full gap-4"
              >
                <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
                <p className="text-sm text-slate-500 font-medium">
                  Loading financial data...
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="content"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.4 }}
                className="flex flex-col gap-6"
              >
                {/* Financial Metrics */}
                <FinancialMetrics allData={allData} />

                {/* Risk Factors & Growth Drivers */}
                <RiskAndGrowth allData={allData} companies={companies} />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

export default App;
