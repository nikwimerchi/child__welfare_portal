import React, { useState, useEffect, useMemo } from 'react';
import { BsXLg, BsCalendar3, BsSearch, BsGeoAlt, BsArrowCounterclockwise, BsHouseDoor, BsChevronDown } from 'react-icons/bs';
import { supabase } from '../../../utils/supabaseClient';
import { RWANDA_LOCATIONS } from '../../data/rwandaLocations';

interface AddChildModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const AddChildModal = ({ isOpen, onClose, onSuccess }: AddChildModalProps) => {
  const [loading, setLoading] = useState(false);
  const [parents, setParents] = useState<any[]>([]);
  const [selectedProvince, setSelectedProvince] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');

  const [formData, setFormData] = useState({
    parent_id: '',
    first_name: '',
    middle_name: '',
    last_name: '',
    dob: '',
    sex: 'Male',
    province: '',
    district: '',
    sector: '',
    cell: '',
    village: ''
  });

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    const fetchParents = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, province, district, sector, cell, village')
        .eq('role', 'parent')
        .order('full_name');
      setParents(data || []);
    };
    if (isOpen) fetchParents();
  }, [isOpen]);

  const provinces = useMemo(() => Object.keys(RWANDA_LOCATIONS), []);
  const districts = useMemo(() =>
    selectedProvince ? Object.keys(RWANDA_LOCATIONS[selectedProvince]) : [],
    [selectedProvince]);
  const sectors = useMemo(() =>
    (selectedProvince && selectedDistrict) ? RWANDA_LOCATIONS[selectedProvince][selectedDistrict] : [],
    [selectedProvince, selectedDistrict]);

  const handleParentSelect = (parentId: string) => {
    const parent = parents.find(p => p.id === parentId);

    if (parent) {
      setSelectedProvince(parent.province || '');
      setSelectedDistrict(parent.district || '');

      setFormData(prev => ({
        ...prev,
        parent_id: parentId,
        province: parent.province || '',
        district: parent.district || '',
        sector: parent.sector || '',
        cell: parent.cell || '',
        village: parent.village || ''
      }));
    } else {
      setFormData(prev => ({ ...prev, parent_id: parentId }));
    }
  };

  const handleResetLocation = () => {
    setSelectedProvince('');
    setSelectedDistrict('');
    setFormData(prev => ({
      ...prev, province: '', district: '', sector: '', cell: '', village: ''
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from('children').insert([{
        ...formData,
        registered_by: user?.id
      }]);

      if (error) throw error;
      onSuccess();
      onClose();
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const LocationSelect = ({ label, value, options, onChange, disabled = false, placeholder }: any) => (
    <div className="flex flex-col gap-1.5 w-full">
      <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
        {label}
      </label>
      <div className="relative group">
        <select
          required
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none rounded-lg border border-stroke bg-transparent py-2.5 pl-4 pr-10 outline-none focus:border-primary dark:border-strokedark dark:bg-form-input text-black dark:text-white transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <option value="" className="bg-white dark:bg-boxdark">{placeholder}</option>
          {options.map((opt: string) => (
            <option key={opt} value={opt} className="bg-white dark:bg-boxdark">{opt}</option>
          ))}
        </select>
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 group-focus-within:text-primary transition-colors">
          <BsChevronDown size={14} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
      <div className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl dark:bg-boxdark border border-stroke dark:border-strokedark overflow-hidden">
        <div className="flex justify-between items-center bg-[#F9FAFB] dark:bg-[#24303F] px-8 py-5 border-b border-stroke dark:border-strokedark">
          <h3 className="text-xl font-bold text-black dark:text-white">Register New Child</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-danger transition-all"><BsXLg size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 max-h-[85vh] overflow-y-auto custom-scrollbar">
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-3">

            <div className="sm:col-span-3">
              <label className="mb-2.5 block text-sm font-semibold text-black dark:text-white">Head of Family</label>
              <div className="relative group">
                <select
                  required
                  className="w-full appearance-none rounded-lg border-[1.5px] border-stroke bg-transparent py-3 pl-11 pr-10 outline-none focus:border-primary dark:border-strokedark dark:bg-form-input text-black dark:text-white transition-all"
                  value={formData.parent_id}
                  onChange={(e) => handleParentSelect(e.target.value)}
                >
                  <option className="bg-white dark:bg-boxdark" value="">Select Parent...</option>
                  {parents.map(p => <option key={p.id} value={p.id} className="bg-white dark:bg-boxdark">{p.full_name}</option>)}
                </select>
                <BsSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 group-focus-within:text-primary"><BsChevronDown /></div>
              </div>
            </div>

            {['first_name', 'middle_name', 'last_name'].map((field) => (
              <div key={field}>
                <label className="mb-2.5 block text-sm font-semibold text-black dark:text-white capitalize">{field.replace('_', ' ')}</label>
                <input
                  type="text"
                  required={field !== 'middle_name'}
                  value={(formData as any)[field]}
                  className="w-full rounded-lg border-[1.5px] border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white"
                  onChange={(e) => setFormData({ ...formData, [field]: e.target.value })}
                />
              </div>
            ))}

            <div className="sm:col-span-2">
              <label className="mb-2.5 block text-sm font-semibold text-black dark:text-white">Date of Birth</label>
              <div className="relative">
                <input required type="date" value={formData.dob} max={today} className="w-full rounded-lg border-[1.5px] border-stroke bg-transparent py-3 pl-11 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white"
                  onChange={(e) => setFormData({ ...formData, dob: e.target.value })} />
                <BsCalendar3 className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              </div>
            </div>

            <div className="flex flex-col">
              <label className="mb-2.5 block text-sm font-semibold text-black dark:text-white">Sex</label>
              <div className="relative group">
                <select className="w-full appearance-none rounded-lg border-[1.5px] border-stroke bg-transparent py-3 px-4 outline-none focus:border-primary dark:bg-form-input text-black dark:text-white"
                  value={formData.sex} onChange={(e) => setFormData({ ...formData, sex: e.target.value })}>
                  <option className="bg-white dark:bg-boxdark" value="Male">Male</option>
                  <option className="bg-white dark:bg-boxdark" value="Female">Female</option>
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 group-focus-within:text-primary"><BsChevronDown /></div>
              </div>
            </div>

            <div className="sm:col-span-3 border-t border-stroke dark:border-strokedark pt-6 mt-2">
              <div className="flex justify-between items-center mb-6">
                <h4 className="text-md font-bold flex items-center gap-2 text-black dark:text-white"><BsGeoAlt /> Family Residence</h4>
                <button type="button" onClick={handleResetLocation} className="text-xs flex items-center gap-1 text-primary hover:underline transition-all">
                  <BsArrowCounterclockwise /> Change Location
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <LocationSelect
                  label="Province"
                  value={selectedProvince}
                  options={provinces}
                  placeholder="Select Province"
                  onChange={(val: string) => {
                    setSelectedProvince(val);
                    setSelectedDistrict('');
                    setFormData({ ...formData, province: val, district: '', sector: '', cell: '', village: '' });
                  }}
                />

                <LocationSelect
                  label="District"
                  value={selectedDistrict}
                  options={districts}
                  disabled={!selectedProvince}
                  placeholder="Select District"
                  onChange={(val: string) => {
                    setSelectedDistrict(val);
                    setFormData({ ...formData, district: val, sector: '', cell: '', village: '' });
                  }}
                />

                <LocationSelect
                  label="Sector"
                  value={formData.sector}
                  options={sectors}
                  disabled={!selectedDistrict}
                  placeholder="Select Sector"
                  onChange={(val: string) => setFormData({ ...formData, sector: val, cell: '', village: '' })}
                />

                <div>
                  <label className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Cell</label>
                  <input type="text" placeholder="Cell name" value={formData.cell} className="w-full rounded-lg border border-stroke bg-transparent py-2.5 px-4 outline-none focus:border-primary dark:border-strokedark dark:bg-form-input text-black dark:text-white"
                    onChange={(e) => setFormData({ ...formData, cell: e.target.value })} />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Village / Umudugudu</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"><BsHouseDoor size={16} /></span>
                    <input required type="text" placeholder="Village name" value={formData.village} className="w-full rounded-lg border border-stroke bg-transparent py-2.5 pl-11 pr-4 outline-none focus:border-primary dark:border-strokedark dark:bg-form-input text-black dark:text-white"
                      onChange={(e) => setFormData({ ...formData, village: e.target.value })} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-12 flex flex-col-reverse sm:flex-row gap-4">
            <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-stroke py-4 font-bold text-black dark:text-white hover:bg-gray-100 dark:hover:bg-meta-4 transition-all">Cancel</button>
            <button type="submit" disabled={loading} className="flex-1 rounded-xl bg-primary py-4 font-bold text-white shadow-lg hover:bg-opacity-90 transition-all flex items-center justify-center gap-2">
              {loading ? "Registering..." : "Register "}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddChildModal;