import { useEffect, useState, useMemo, useCallback } from 'react';
import { supabase } from '../../utils/supabaseClient';
import {
  BsSearch,
  BsPersonPlus,
  BsArrowRight,
  BsPersonCircle
} from 'react-icons/bs';
import AddChildModal from '../../src/components/Modals/AddChildModal';

interface Child {
  id: string;
  first_name: string;
  last_name: string;
  dob: string;
  district: string;
  sector: string;
  village: string;
  profiles: { full_name: string };
  measurements: { status: string; recorded_at: string }[];
}

const AdminChildRecords = () => {
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedSector, setSelectedSector] = useState('');
  const [selectedVillage, setSelectedVillage] = useState('');

  const fetchAllChildren = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('children')
        .select(`
          *,
          profiles:parent_id (full_name),
          measurements (status, recorded_at)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setChildren(data || []);
    } catch (error) {
      console.error('Error fetching child records:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllChildren();
  }, [fetchAllChildren]);

  const getLatestStatus = (measurements: Child['measurements']) => {
    if (!measurements || measurements.length === 0) return 'No Data';
    return [...measurements].sort((a, b) =>
      new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
    )[0].status;
  };

  const districts = useMemo(() =>
    Array.from(new Set(children.map(c => c.district).filter(Boolean))).sort(),
    [children]);

  const sectors = useMemo(() =>
    Array.from(new Set(children
      .filter(c => !selectedDistrict || c.district === selectedDistrict)
      .map(c => c.sector)
      .filter(Boolean)
    )).sort(),
    [children, selectedDistrict]);

  const villages = useMemo(() =>
    Array.from(new Set(children
      .filter(c => (!selectedDistrict || c.district === selectedDistrict) &&
        (!selectedSector || c.sector === selectedSector))
      .map(c => c.village)
      .filter(Boolean)
    )).sort(),
    [children, selectedDistrict, selectedSector]);

  const filteredChildren = useMemo(() => {
    return children.filter((child) => {
      const fullName = `${child.first_name} ${child.last_name}`.toLowerCase();
      const matchesName = fullName.includes(searchTerm.toLowerCase());
      const matchesDistrict = !selectedDistrict || child.district === selectedDistrict;
      const matchesSector = !selectedSector || child.sector === selectedSector;
      const matchesVillage = !selectedVillage || child.village === selectedVillage;
      return matchesName && matchesDistrict && matchesSector && matchesVillage;
    });
  }, [children, searchTerm, selectedDistrict, selectedSector, selectedVillage]);

  const stats = useMemo(() => {
    const counts = { Red: 0, Yellow: 0, Green: 0, Total: filteredChildren.length };
    filteredChildren.forEach(c => {
      const s = getLatestStatus(c.measurements);
      if (s === 'Red') counts.Red++;
      else if (s === 'Yellow') counts.Yellow++;
      else if (s === 'Green') counts.Green++;
    });
    return counts;
  }, [filteredChildren]);

  return (
    <div className="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-black dark:text-white">Children Register</h2>
          <p className="text-sm text-gray-500 font-medium">Monitoring child nutrition across sectors</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2.5 rounded-lg bg-primary py-3 px-6 text-center font-medium text-white hover:bg-opacity-90 transition-all shadow-md"
        >
          <BsPersonPlus size={20} /> New
        </button>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-4">
        {[
          { label: 'Total', val: stats.Total, color: 'text-gray-400', border: 'border-stroke' },
          { label: 'Normal', val: stats.Green, color: 'text-success', border: 'border-success' },
          { label: 'Moderate', val: stats.Yellow, color: 'text-warning', border: 'border-warning' },
          { label: 'Severe', val: stats.Red, color: 'text-danger', border: 'border-danger' },
        ].map((card) => (
          <div key={card.label} className={`rounded-xl border-l-4 ${card.border} bg-white p-5 shadow-sm dark:border-strokedark dark:bg-boxdark`}>
            <p className={`text-xs font-bold uppercase ${card.color} mb-1`}>{card.label}</p>
            <h4 className="text-2xl font-bold text-black dark:text-white">{card.val}</h4>
          </div>
        ))}
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-5">
        <div className="relative md:col-span-2">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"><BsSearch /></span>
          <input
            type="text"
            placeholder="Search by name..."
            className="w-full rounded-lg border border-stroke bg-white py-3 pl-11 outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark dark:text-white"
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          className="rounded-lg border border-stroke bg-white py-3 px-4 outline-none dark:border-strokedark dark:bg-boxdark dark:text-white"
          value={selectedDistrict}
          onChange={(e) => {
            setSelectedDistrict(e.target.value);
            setSelectedSector('');
            setSelectedVillage('');
          }}
        >
          <option value="">All Districts</option>
          {districts.map(d => <option key={d} value={d}>{d}</option>)}
        </select>

        <select
          className="rounded-lg border border-stroke bg-white py-3 px-4 outline-none dark:border-strokedark dark:bg-boxdark dark:text-white"
          value={selectedSector}
          onChange={(e) => {
            setSelectedSector(e.target.value);
            setSelectedVillage('');
          }}
        >
          <option value="">All Sectors</option>
          {sectors.map(s => <option key={s} value={s}>{s}</option>)}
        </select>

        <select
          className="rounded-lg border border-stroke bg-white py-3 px-4 outline-none dark:border-strokedark dark:bg-boxdark dark:text-white"
          value={selectedVillage}
          onChange={(e) => setSelectedVillage(e.target.value)}
        >
          <option value="">All Villages</option>
          {villages.map(v => <option key={v} value={v}>{v}</option>)}
        </select>
      </div>

      <div className="rounded-sm border border-stroke bg-white shadow-default dark:border-strokedark dark:bg-boxdark overflow-hidden">
        <div className="max-w-full overflow-x-auto">
          <table className="w-full table-auto">
            <thead>
              <tr className="bg-gray-2 text-left dark:bg-meta-4">
                <th className="py-4 px-4 font-semibold text-black dark:text-white uppercase text-xs">Child Identity</th>
                <th className="py-4 px-4 font-semibold text-black dark:text-white uppercase text-xs">Family & Location</th>
                <th className="py-4 px-4 font-semibold text-black dark:text-white uppercase text-xs">Status</th>
                <th className="py-4 px-4 font-semibold text-black dark:text-white uppercase text-xs text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="p-10 text-center">Loading...</td></tr>
              ) : filteredChildren.length === 0 ? (
                <tr><td colSpan={4} className="p-20 text-center text-gray-500">No records found.</td></tr>
              ) : (
                filteredChildren.map((child) => {
                  const status = getLatestStatus(child.measurements);
                  return (
                    <tr key={child.id} className="border-b border-[#eee] dark:border-strokedark hover:bg-gray-50 dark:hover:bg-meta-4 transition-colors">
                      <td className="py-5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 flex-shrink-0 flex items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-meta-4">
                            <BsPersonCircle size={24} />
                          </div>
                          <div>
                            <p className="font-bold text-black dark:text-white">{child.first_name} {child.last_name}</p>
                            <p className="text-xs text-gray-500">DOB: {new Date(child.dob).toLocaleDateString()}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-5 px-4">
                        <p className="text-sm font-medium text-black dark:text-white">{child.profiles?.full_name}</p>
                        <p className="text-xs text-gray-400 italic">{child.district}, {child.sector}, {child.village}</p>
                      </td>
                      <td className="py-5 px-4">
                        <span className={`inline-flex rounded-full py-1 px-3 text-xs font-bold uppercase ${status === 'Red' ? 'bg-danger/10 text-danger' :
                          status === 'Yellow' ? 'bg-warning/10 text-warning' :
                            status === 'Green' ? 'bg-success/10 text-success' : 'bg-gray-100 text-gray-500'
                          }`}>
                          {status}
                        </span>
                      </td>
                      <td className="py-5 px-4 text-right">
                        <button className="text-primary hover:underline text-sm font-bold flex items-center gap-1 ml-auto">
                          View History <BsArrowRight />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AddChildModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          setIsModalOpen(false);
          fetchAllChildren();
        }}
      />
    </div>
  );
};

export default AdminChildRecords;