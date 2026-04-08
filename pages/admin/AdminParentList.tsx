import { useEffect, useState } from 'react';
import { supabase } from '../../utils/supabaseClient';
import {
  BsSearch,
  BsEnvelope,
  BsGeoAlt,
  BsPersonPlus,
  BsThreeDotsVertical,
  BsPersonCircle,
  BsTelephone,
  BsBuildings
} from 'react-icons/bs';
import AddParentModal from '../../src/components/Modals/AddParentModal';

const AdminParentList = () => {
  const [parents, setParents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchParents = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'parent')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setParents(data || []);
    } catch (error) {
      console.error('Error fetching parents:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchParents();

    const channel = supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
          filter: 'role=eq.parent'
        },
        () => {
          fetchParents();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const filteredParents = parents.filter((parent) => {
    const term = searchTerm.toLowerCase();
    return (
      parent.full_name?.toLowerCase().includes(term) ||
      parent.national_id?.includes(term) ||
      parent.phone_number?.includes(term)
    );
  });

  return (
    <div className="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">
      {/* Header Section */}
      <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold text-black dark:text-white">
            Parents Directory
          </h2>
          <p className="font-medium text-gray-500 dark:text-gray-400 mt-1">
            {parents.length} registered family heads in the system.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-primary py-4 px-6 text-center font-bold text-white hover:bg-opacity-90 shadow-lg transition-all active:scale-95"
        >
          <BsPersonPlus size={20} /> Add New Parent
        </button>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative w-full max-w-[450px]">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
            <BsSearch size={18} />
          </span>
          <input
            type="text"
            placeholder="Search by name, NID, or phone..."
            className="w-full rounded-xl border border-stroke bg-white py-3.5 pl-12 pr-5 text-black outline-none transition focus:border-primary dark:border-strokedark dark:bg-boxdark dark:text-white shadow-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Table Container */}
      <div className="rounded-2xl border border-stroke bg-white shadow-xl dark:border-strokedark dark:bg-boxdark overflow-hidden">
        <div className="max-w-full overflow-x-auto">
          <table className="w-full table-auto">
            <thead>
              <tr className="bg-[#F7F9FC] text-left dark:bg-meta-4 border-b border-stroke dark:border-strokedark">
                <th className="py-5 px-6 font-bold text-[#1C2434] dark:text-white uppercase text-xs tracking-wider">Parent Profile</th>
                <th className="py-5 px-6 font-bold text-[#1C2434] dark:text-white uppercase text-xs tracking-wider">Location Details</th>
                <th className="py-5 px-6 font-bold text-[#1C2434] dark:text-white uppercase text-xs tracking-wider">Contact Info</th>
                <th className="py-5 px-6 font-bold text-[#1C2434] dark:text-white uppercase text-xs tracking-wider text-center">Status</th>
                <th className="py-5 px-6 font-bold text-[#1C2434] dark:text-white uppercase text-xs tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stroke dark:divide-strokedark">
              {loading && parents.length === 0 ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-5 px-6"><div className="h-10 w-48 bg-gray-200 dark:bg-white/10 rounded-lg"></div></td>
                    <td className="py-5 px-6"><div className="h-10 w-32 bg-gray-200 dark:bg-white/10 rounded-lg"></div></td>
                    <td className="py-5 px-6"><div className="h-10 w-40 bg-gray-200 dark:bg-white/10 rounded-lg"></div></td>
                    <td className="py-5 px-6"><div className="mx-auto h-8 w-20 bg-gray-200 dark:bg-white/10 rounded-full"></div></td>
                    <td className="py-5 px-6"><div className="ml-auto h-10 w-10 bg-gray-200 dark:bg-white/10 rounded-lg"></div></td>
                  </tr>
                ))
              ) : filteredParents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-20 text-center text-gray-500 font-medium">
                    <div className="flex flex-col items-center gap-2">
                      <BsSearch size={40} className="text-gray-300" />
                      <p>No family records found matching your search.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredParents.map((parent) => (
                  <tr key={parent.id} className="hover:bg-[#F9FAFB] dark:hover:bg-white/5 transition-colors group">
                    <td className="py-5 px-6">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                          <BsPersonCircle size={28} />
                        </div>
                        <div>
                          <h5 className="font-bold text-[#1C2434] dark:text-white group-hover:text-primary transition-colors">
                            {parent.full_name}
                          </h5>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] uppercase font-bold text-gray-400 bg-gray-100 dark:bg-white/5 px-2 py-0.5 rounded">ID</span>
                            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 font-mono tracking-tight">
                              {parent.national_id || 'Not Provided'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-5 px-6">
                      <div className="flex flex-col gap-1">
                        <p className="flex items-center gap-2 text-sm font-semibold text-black dark:text-white">
                          <BsGeoAlt className="text-primary" size={14} />
                          {parent.village || 'N/A'}
                        </p>
                        <p className="flex items-center gap-2 text-xs text-gray-500">
                          <BsBuildings size={12} /> {parent.sector || 'N/A'}
                        </p>
                      </div>
                    </td>

                    <td className="py-5 px-6">
                      <div className="flex flex-col gap-1">
                        <p className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                          <BsTelephone size={14} className="text-primary/70" /> {parent.phone_number || 'No Phone'}
                        </p>
                        {parent.email && (
                          <p className="flex items-center gap-2 text-xs text-gray-400">
                            <BsEnvelope size={12} /> {parent.email}
                          </p>
                        )}
                      </div>
                    </td>

                    <td className="py-5 px-6 text-center">
                      <span className="inline-flex items-center rounded-full bg-success/10 py-1.5 px-4 text-xs font-bold text-success border border-success/20">
                        Active
                      </span>
                    </td>

                    <td className="py-5 px-6 text-right">
                      <button className="text-gray-400 hover:text-primary p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 transition-all">
                        <BsThreeDotsVertical size={20} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AddParentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchParents}
      />
    </div>
  );
};

export default AdminParentList;