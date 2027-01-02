/* src/pages/Profile.tsx */
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  BsShieldCheck,
  BsPencilSquare,
  BsCheckLg,
  BsXLg,
  BsGeoAlt,
  BsInfoCircle,
} from 'react-icons/bs';
import { toast } from 'react-hot-toast';

import { useAuth } from '../src/hooks/useAuth';
import { supabase } from '../utils/supabaseClient';
import { AvatarUploader, ChangePasswordForm } from '../src/components/profile';
import Loader from '../src/common/Loader/Index';

// ─── Types & Constants ───────────────────────────────────
interface ProfileFormData {
  fullName: string;
  province: string;
  district: string;
  sector: string;
  bio: string;
}

const EMPTY_FORM: ProfileFormData = {
  fullName: '',
  province: '',
  district: '',
  sector: '',
  bio: '',
};

const ROLE_COLORS: Record<string, string> = {
  admin: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-200 dark:border-red-800/40',
  advisor: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800/40',
  parent: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-200 dark:border-green-800/40',
};

// Cascading Province -> District -> Sector hierarchy (Rwanda administrative structure)
const LOCATION_HIERARCHY: Record<string, Record<string, string[]>> = {
  'Kigali City': {
    Gasabo: ['Bumbogo', 'Gatsata', 'Gikomero', 'Gisozi', 'Jabana', 'Jali', 'Kacyiru', 'Kimihurura', 'Kimironko', 'Kinyinya', 'Ndera', 'Nduba', 'Remera', 'Rusororo', 'Rutunga'],
    Kicukiro: ['Gahanga', 'Gatenga', 'Gikondo', 'Kagarama', 'Kanombe', 'Kicukiro', 'Kigarama', 'Masaka', 'Niboye', 'Nyarugunga'],
    Nyarugenge: ['Gitega', 'Kanyinya', 'Kigali', 'Kimisagara', 'Mageragere', 'Muhima', 'Nyakabanda', 'Nyamirambo', 'Nyarugenge', 'Rwezamenyo'],
  },
  'Northern Province': {
    Burera: ['Bungwe', 'Butaro', 'Cyanika', 'Cyeru', 'Gahunga', 'Gatebe', 'Gitovu', 'Kagogo', 'Kinoni', 'Kinyababa', 'Kivuye', 'Nemba', 'Rugarama', 'Rugengabari', 'Ruhunde', 'Rusarabuye', 'Rwerere'],
    Gakenke: ['Busengo', 'Coko', 'Cyabingo', 'Gakenke', 'Gashenyi', 'Janja', 'Kamubuga', 'Karambo', 'Kivuruga', 'Mataba', 'Minazi', 'Muhondo', 'Muyongwe', 'Muzo', 'Nemba', 'Ruli', 'Rusasa', 'Rushashi'],
    Gicumbi: ['Bukure', 'Bwisige', 'Byumba', 'Cyumba', 'Giti', 'Kageyo', 'Kaniga', 'Manyagiro', 'Miyove', 'Mukarange', 'Muko', 'Mutete', 'Nyamiyaga', 'Nyankenke II', 'Rubaya', 'Rukomo', 'Rushaki', 'Rutare', 'Ruvune', 'Rwamiko', 'Shangasha'],
    Musanze: ['Busogo', 'Cyuve', 'Gacaca', 'Gashaki', 'Gataraga', 'Kimonyi', 'Kinigi', 'Muhoza', 'Muko', 'Musanze', 'Nyange', 'Remera', 'Rwaza', 'Shingiro'],
    Rulindo: ['Base', 'Burega', 'Bushoki', 'Buyoga', 'Cyinzuzi', 'Cyungo', 'Kinihira', 'Kisaro', 'Masoro', 'Mbogo', 'Murambi', 'Ngoma', 'Ntarabana', 'Rukozo', 'Rusiga', 'Shyorongi', 'Tumba'],
  },
  'Southern Province': {
    Gisagara: ['Gikonko', 'Gishubi', 'Kansi', 'Kibilizi', 'Kigembe', 'Mamba', 'Muganza', 'Mugombwa', 'Mukindo', 'Musha', 'Ndora', 'Nyanza', 'Save'],
    Huye: ['Gishamvu', 'Karama', 'Kigoma', 'Kinazi', 'Maraba', 'Mbazi', 'Mukura', 'Ngoma', 'Ruhashya', 'Rusatira', 'Rwaniro', 'Simbi', 'Tumba'],
    Kamonyi: ['Gacurabwenge', 'Karama', 'Kayenzi', 'Kayumbu', 'Mugina', 'Musambira', 'Ngamba', 'Nyamiyaga', 'Nyarubaka', 'Rugalika', 'Rukoma', 'Runda'],
    Muhanga: ['Cyeza', 'Kabarondo', 'Kibangu', 'Kiyumba', 'Muhanga', 'Mushishiro', 'Nyabinoni', 'Nyamabuye', 'Nyarusange', 'Rongi', 'Rugendabari', 'Shyogwe'],
    Nyamagabe: ['Buruhukiro', 'Cyanika', 'Gasaka', 'Gatare', 'Kaduha', 'Kamegeri', 'Kibirizi', 'Kibumbwe', 'Kitabi', 'Mbazi', 'Mugano', 'Musange', 'Musebeya', 'Mushubi', 'Nkomane', 'Tare', 'Uwinkingi'],
    Nyanza: ['Busasamana', 'Busoro', 'Cyabakamyi', 'Kibirizi', 'Kigoma', 'Mukingo', 'Muyira', 'Ntyazo', 'Nyagisozi', 'Rwabicuma'],
    Nyaruguru: ['Busanze', 'Cyahinda', 'Kibeho', 'Kivu', 'Mata', 'Munini', 'Ngera', 'Ngoma', 'Nyabimata', 'Nyagisozi', 'Ruheru', 'Ruramba', 'Rusenge'],
    Ruhango: ['Byimana', 'Kabagali', 'Kinazi', 'Kinihira', 'Mbuye', 'Mwendo', 'Ntongwe', 'Ruhango'],
  },
  'Eastern Province': {
    Bugesera: ['Gashora', 'Juru', 'Kamabuye', 'Mareba', 'Mayange', 'Musenyi', 'Mwogo', 'Ngeruka', 'Ntarama', 'Nyamata', 'Nyarugenge', 'Rilima', 'Ruhuha', 'Rweru', 'Shyara'],
    Gatsibo: ['Gasange', 'Gatsibo', 'Gitoki', 'Kabarore', 'Kageyo', 'Kiramuruzi', 'Kiziguro', 'Muhura', 'Murambi', 'Ngarama', 'Nyagihanga', 'Remera', 'Rugarama', 'Rwimbogo'],
    Kayonza: ['Gahini', 'Kabare', 'Kabarondo', 'Mukarange', 'Murama', 'Murundi', 'Mwiri', 'Ndego', 'Nyamirama', 'Rukara', 'Ruramira', 'Rwinkwavu'],
    Kirehe: ['Gahara', 'Gatore', 'Kigarama', 'Kigina', 'Kirehe', 'Mahama', 'Mpanga', 'Musaza', 'Mushikiri', 'Nasho', 'Nyamugari', 'Nyarubuye'],
    Ngoma: ['Gashanda', 'Jarama', 'Karembo', 'Kazo', 'Kibungo', 'Mugesera', 'Murama', 'Mutenderi', 'Remera', 'Rukira', 'Rukumberi', 'Rurenge', 'Sake', 'Zaza'],
    Nyagatare: ['Gatunda', 'Karama', 'Karangazi', 'Katabagemu', 'Kiyombe', 'Matimba', 'Mimuri', 'Mukama', 'Musheli', 'Nyagatare', 'Rukomo', 'Rwempasha', 'Rwimiyaga', 'Tabagwe'],
    Rwamagana: ['Fumbwe', 'Gahengeri', 'Gishari', 'Karenge', 'Kigabiro', 'Muhazi', 'Musha', 'Muyumbu', 'Mwulire', 'Nyakaliro', 'Nzige', 'Rubona', 'Rwamagana'],
  },
  'Western Province': {
    Karongi: ['Bwishyura', 'Gishari', 'Gishyita', 'Gitesi', 'Mubuga', 'Murambi', 'Murundi', 'Mutuntu', 'Rubengera', 'Rugabano', 'Ruganda', 'Rwankuba', 'Twumba'],
    Ngororero: ['Bwira', 'Gatumba', 'Hindiro', 'Kabaya', 'Kageyo', 'Kavumu', 'Matyazo', 'Muhanda', 'Muhororo', 'Ndaro', 'Ngororero', 'Nyange', 'Sovu'],
    Nyabihu: ['Bigogwe', 'Jenda', 'Jomba', 'Kabatwa', 'Karago', 'Kintobo', 'Mukamira', 'Muringa', 'Rambura', 'Rugera', 'Rurembo', 'Shyira'],
    Nyamasheke: ['Bushekeri', 'Bushenge', 'Cyato', 'Gihombo', 'Kagano', 'Kanjongo', 'Karambi', 'Karengera', 'Kirimbi', 'Macuba', 'Mahembe', 'Nyabitekeri', 'Rangiro', 'Ruharambuga', 'Shangi'],
    Rubavu: ['Bugeshi', 'Busasamana', 'Cyanzarwe', 'Gisenyi', 'Kanama', 'Kanzenze', 'Mudende', 'Nyakiliba', 'Nyamyumba', 'Nyundo', 'Rubavu', 'Rugerero'],
    Rusizi: ['Bugarama', 'Butare', 'Bweyeye', 'Gashonga', 'Giheke', 'Gihundwe', 'Gitambi', 'Kamembe', 'Muganza', 'Mururu', 'Nkanka', 'Nkombo', 'Nkungu', 'Nyakabuye', 'Nyakarenzo', 'Nzahaha', 'Rwimbogo'],
    Rutsiro: ['Boneza', 'Gihango', 'Kigeyo', 'Kivumu', 'Manihira', 'Mukura', 'Murunda', 'Musasa', 'Mushonyi', 'Mushubati', 'Nyabirasi', 'Ruhango', 'Rusebeya'],
  },
};

const PROVINCES = Object.keys(LOCATION_HIERARCHY);

// ─── Helpers ─────────────────────────────────────────────
const getDistrictsForProvince = (province: string): string[] => {
  const districtsMap = LOCATION_HIERARCHY[province];
  return districtsMap ? Object.keys(districtsMap) : [];
};

const getSectorsForDistrict = (province: string, district: string): string[] => {
  return LOCATION_HIERARCHY[province]?.[district] ?? [];
};

const withCustomOption = (options: string[], currentValue: string): string[] => {
  if (!currentValue || options.includes(currentValue)) return options;
  return [currentValue, ...options];
};

// ─── Component ───────────────────────────────────────────
const Profile = () => {
  const { user, role, profile, loading: authLoading } = useAuth();

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<ProfileFormData>(EMPTY_FORM);
  const [snapshot, setSnapshot] = useState<ProfileFormData>(EMPTY_FORM);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string>('');

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const initialData = useMemo<ProfileFormData>(
    () => ({
      fullName: profile?.full_name ?? user?.user_metadata?.full_name ?? '',
      province: profile?.province ?? user?.user_metadata?.province ?? '',
      district: profile?.district ?? user?.user_metadata?.district ?? '',
      sector: profile?.sector ?? user?.user_metadata?.sector ?? '',
      bio: profile?.bio ?? user?.user_metadata?.bio ?? '',
    }),
    [profile, user]
  );

  useEffect(() => {
    if (isEditing || isSaving) return;
    setFormData(initialData);
    setSnapshot(initialData);
  }, [initialData, isEditing, isSaving]);

  useEffect(() => {
    setAvatarUrl(profile?.avatar_url ?? user?.user_metadata?.avatar_url ?? null);
  }, [profile?.avatar_url, user?.user_metadata?.avatar_url]);

  const provinceOptions = useMemo(
    () => withCustomOption(PROVINCES, formData.province),
    [formData.province]
  );

  const districtOptions = useMemo(
    () => withCustomOption(getDistrictsForProvince(formData.province), formData.district),
    [formData.province, formData.district]
  );

  const sectorOptions = useMemo(
    () =>
      withCustomOption(
        getSectorsForDistrict(formData.province, formData.district),
        formData.sector
      ),
    [formData.province, formData.district, formData.sector]
  );

  const handleEdit = useCallback(() => {
    setNameError('');
    setSnapshot(formData);
    setIsEditing(true);
  }, [formData]);

  const handleCancel = useCallback(() => {
    setNameError('');
    setFormData(snapshot);
    setIsEditing(false);
  }, [snapshot]);

  const handleFieldChange = useCallback(
    <K extends keyof ProfileFormData>(key: K, value: ProfileFormData[K]) => {
      if (key === 'fullName') setNameError('');
      setFormData((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleProvinceChange = useCallback((nextProvince: string) => {
    setFormData((prev) => ({
      ...prev,
      province: nextProvince,
      district: '',
      sector: '',
    }));
  }, []);

  const handleDistrictChange = useCallback((nextDistrict: string) => {
    setFormData((prev) => ({
      ...prev,
      district: nextDistrict,
      sector: '',
    }));
  }, []);

  const handleUpdate = useCallback(async () => {
    if (isSaving) return;

    const fullName = formData.fullName.trim();
    const province = formData.province.trim();
    const district = formData.district.trim();
    const sector = formData.sector.trim();
    const bio = formData.bio.trim();

    if (!fullName) {
      setNameError('Full name is required.');
      toast.error('Full name is required');
      return;
    }

    try {
      setIsSaving(true);

      const {
        data: { user: authUser },
        error: getUserError,
      } = await (supabase.auth as any).getUser();

      if (getUserError || !authUser) {
        if (mountedRef.current) toast.error('Not authenticated');
        return;
      }

      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          full_name: fullName,
          province: province || null,
          district: district || null,
          sector: sector || null,
          bio: bio || null,
        })
        .eq('id', authUser.id);
      if (profileError) throw profileError;

      const { error: authError } = await (supabase.auth as any).updateUser({
        data: {
          full_name: fullName,
          province,
          district,
          sector,
          bio,
        },
      });
      if (authError) throw authError;

      const updated: ProfileFormData = { fullName, province, district, sector, bio };
      if (mountedRef.current) {
        setFormData(updated);
        setSnapshot(updated);
        setNameError('');
        setIsEditing(false);
        toast.success('Profile updated successfully');
      }
    } catch (error) {
      console.error('Update failed:', error);
      if (mountedRef.current) {
        toast.error('Failed to update profile. Please try again.');
      }
    } finally {
      if (mountedRef.current) setIsSaving(false);
    }
  }, [formData, isSaving]);

  if (authLoading) {
    return <Loader label="Loading your profile..." />;
  }

  const normalizedRole = typeof role === 'string' ? role.toLowerCase() : '';
  const roleBadgeClass =
    ROLE_COLORS[normalizedRole] ??
    'bg-gray-100 text-gray-700 dark:bg-meta-4 dark:text-gray-300 border-stroke dark:border-strokedark';

  const formattedLocation = [formData.sector, formData.district, formData.province]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="mx-auto max-w-screen-2xl p-3 sm:p-4 md:p-6 2xl:p-10">
      <div className="overflow-hidden rounded-2xl border border-stroke bg-white shadow-sm dark:border-strokedark dark:bg-boxdark">
        {/* Banner */}
        <div className="relative z-20 h-32 bg-gradient-to-r from-primary/30 via-blue-100 to-emerald-50 dark:h-44 dark:from-primary/20 dark:via-slate-800 dark:to-slate-900" />

        <div className="px-4 pb-6 text-center lg:pb-8 xl:pb-11.5">
          {/* Avatar with upload */}
          {user && (
            <AvatarUploader
              userId={user.id}
              fullName={formData.fullName || profile?.full_name}
              currentUrl={avatarUrl}
              onUploaded={setAvatarUrl}
            />
          )}

          <div className="mt-4">
            {!isEditing ? (
              <div className="flex flex-col items-center">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                  <h3 className="max-w-full break-words text-xl font-bold uppercase tracking-tight text-black dark:text-white sm:text-2xl">
                    {formData.fullName || 'System User'}
                  </h3>
                  {role && (
                    <span
                      className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-bold uppercase tracking-wide ${roleBadgeClass}`}
                    >
                      {role}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleEdit}
                    className="cursor-pointer rounded-lg p-2 text-primary transition-all hover:scale-110 hover:bg-primary/10"
                    title="Edit Profile"
                    aria-label="Edit profile"
                  >
                    <BsPencilSquare size={20} />
                  </button>
                </div>

                {formattedLocation && (
                  <p className="mt-1 flex items-center gap-1 text-sm font-medium text-bodydark2 dark:text-gray-400">
                    <BsGeoAlt /> {formattedLocation}
                  </p>
                )}
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleUpdate();
                }}
                className="mx-auto max-w-xl space-y-4 rounded-2xl border border-stroke bg-gray-50 p-4 text-left dark:border-strokedark dark:bg-meta-4 sm:p-6"
              >
                <div>
                  <label
                    htmlFor="profile-full-name"
                    className="mb-2 block text-xs font-bold uppercase text-black dark:text-white"
                  >
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="profile-full-name"
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => handleFieldChange('fullName', e.target.value)}
                    className={`w-full rounded-lg border ${nameError ? 'border-red-500' : 'border-stroke dark:border-strokedark'
                      } bg-white px-4 py-2.5 text-sm text-black outline-none focus:border-primary dark:bg-boxdark dark:text-white`}
                  />
                  {nameError && <p className="mt-1 text-xs text-red-500">{nameError}</p>}
                </div>

                {/* Cascading Administrative Location Selectors */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="profile-province"
                      className="mb-2 block text-xs font-bold uppercase text-black dark:text-white"
                    >
                      Province
                    </label>
                    <select
                      id="profile-province"
                      value={formData.province}
                      onChange={(e) => handleProvinceChange(e.target.value)}
                      className="w-full cursor-pointer rounded-lg border border-stroke bg-white px-3 py-2.5 text-sm text-black outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark dark:text-white"
                    >
                      <option value="">Select Province</option>
                      {provinceOptions.map((prov) => (
                        <option key={prov} value={prov}>
                          {prov}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="profile-district"
                      className="mb-2 block text-xs font-bold uppercase text-black dark:text-white"
                    >
                      District
                    </label>
                    <select
                      id="profile-district"
                      value={formData.district}
                      disabled={!formData.province}
                      onChange={(e) => handleDistrictChange(e.target.value)}
                      className="w-full cursor-pointer rounded-lg border border-stroke bg-white px-3 py-2.5 text-sm text-black outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-50 dark:border-strokedark dark:bg-boxdark dark:text-white"
                    >
                      <option value="">
                        {formData.province ? 'Select District' : 'Province first'}
                      </option>
                      {districtOptions.map((dist) => (
                        <option key={dist} value={dist}>
                          {dist}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="profile-sector"
                      className="mb-2 block text-xs font-bold uppercase text-black dark:text-white"
                    >
                      Sector
                    </label>
                    <select
                      id="profile-sector"
                      value={formData.sector}
                      disabled={!formData.district}
                      onChange={(e) => handleFieldChange('sector', e.target.value)}
                      className="w-full cursor-pointer rounded-lg border border-stroke bg-white px-3 py-2.5 text-sm text-black outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-50 dark:border-strokedark dark:bg-boxdark dark:text-white"
                    >
                      <option value="">
                        {formData.district ? 'Select Sector' : 'District first'}
                      </option>
                      {sectorOptions.map((sec) => (
                        <option key={sec} value={sec}>
                          {sec}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-col items-stretch gap-2 pt-2 sm:flex-row sm:items-center sm:gap-3">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-green-600 font-semibold text-white transition-all hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSaving ? (
                      <Loader fullScreen={false} size="sm" color="border-white" />
                    ) : (
                      <BsCheckLg />
                    )}
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={isSaving}
                    className="flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-red-600 font-semibold text-white transition-all hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <BsXLg /> Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Quick Stats */}
            <div className="mx-auto mb-8 mt-8 grid max-w-2xl grid-cols-1 rounded-2xl border border-stroke bg-gray-50/60 py-4 dark:border-strokedark dark:bg-meta-4/60 sm:grid-cols-2">
              <div className="flex flex-col items-center border-b border-stroke px-4 pb-3 dark:border-strokedark sm:border-b-0 sm:border-r sm:pb-0">
                <span className="text-[10px] font-black uppercase tracking-widest text-bodydark2 dark:text-gray-400">
                  Security Level
                </span>
                <span className="mt-1 flex items-center gap-1.5 text-sm font-bold text-green-600 dark:text-green-400">
                  <BsShieldCheck /> {(role || 'USER').toString().toUpperCase()}
                </span>
              </div>
              <div className="flex flex-col items-center px-4 pt-3 sm:pt-0">
                <span className="text-[10px] font-black uppercase tracking-widest text-bodydark2 dark:text-gray-400">
                  Verified Email
                </span>
                <span className="mt-1 max-w-full truncate px-3 text-center text-sm font-bold text-black dark:text-white sm:px-0">
                  {user?.email || 'N/A'}
                </span>
              </div>
            </div>

            {/* About User */}
            <div className="mx-auto max-w-2xl border-t border-stroke pt-6 text-left dark:border-strokedark">
              <h4 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-black dark:text-white">
                <BsInfoCircle className="text-primary" /> About User
              </h4>
              {isEditing ? (
                <textarea
                  rows={4}
                  value={formData.bio}
                  onChange={(e) => handleFieldChange('bio', e.target.value)}
                  className="w-full rounded-lg border border-stroke bg-gray-50 px-4 py-3 text-sm text-black outline-none transition-all focus:border-primary dark:border-strokedark dark:bg-meta-4 dark:text-white"
                  placeholder="Share a brief bio..."
                />
              ) : (
                <p className="text-sm italic leading-relaxed text-bodydark2 dark:text-gray-400">
                  {formData.bio ||
                    'No bio information provided. Update your profile to add a personal touch.'}
                </p>
              )}
            </div>

            {/* Change Password */}
            <div className="mx-auto mt-8 max-w-2xl">
              <ChangePasswordForm />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;