import { useRef, useState } from 'react';
import { BsPersonCircle, BsCameraFill } from 'react-icons/bs';
import { toast } from 'react-hot-toast';
import { supabase } from '../../../utils/supabaseClient';
import Loader from '../../common/Loader/Index';

interface AvatarUploaderProps {
  userId: string;
  fullName?: string;
  currentUrl?: string | null;
  onUploaded: (publicUrl: string) => void;
}

const MAX_SIZE = 2 * 1024 * 1024; // 2 MB

const AvatarUploader = ({ userId, fullName, currentUrl, onUploaded }: AvatarUploaderProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(currentUrl ?? null);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file.');
      return;
    }
    if (file.size > MAX_SIZE) {
      toast.error('Image must be smaller than 2 MB.');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);

    try {
      setIsUploading(true);

      const ext = file.name.split('.').pop() ?? 'png';
      const path = `${userId}/avatar-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true, cacheControl: '3600' });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
      const publicUrl = urlData.publicUrl;

      const { error: dbError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', userId);
      if (dbError) throw dbError;

      setPreview(publicUrl);
      onUploaded(publicUrl);
      toast.success('Avatar updated!');
    } catch (err) {
      console.error('Avatar upload failed:', err);
      toast.error('Failed to upload avatar.');
      setPreview(currentUrl ?? null);
    } finally {
      setIsUploading(false);
      URL.revokeObjectURL(objectUrl);
    }
  };

  return (
    <div className="relative z-30 mx-auto -mt-16 h-28 w-28 rounded-full bg-white/40 p-1 backdrop-blur sm:-mt-20 sm:h-40 sm:w-40 sm:p-3">
      <div className="group relative flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-gray-2 shadow-solid-3 dark:bg-meta-4">
        {preview ? (
          <img
            src={preview}
            alt={fullName ? `${fullName}'s avatar` : 'Avatar'}
            className="h-full w-full rounded-full object-cover"
          />
        ) : (
          <BsPersonCircle size={72} className="text-bodydark2 sm:h-[100px] sm:w-[100px]" />
        )}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
          aria-label="Change avatar"
          className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 transition-opacity group-hover:opacity-100 disabled:cursor-not-allowed"
        >
          {isUploading ? (
            <Loader fullScreen={false} size="sm" color="border-white" />
          ) : (
            <BsCameraFill className="text-white" size={28} />
          )}
        </button>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
};

export default AvatarUploader;