// src/pages/admin/AddAppointmentPage.tsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BsArrowLeft, BsCalendar2Check } from 'react-icons/bs';

const AddAppointmentPage = () => {
    const navigate = useNavigate();

    return (
        <div className="mx-auto flex max-w-4xl flex-col gap-6 p-4 md:p-6">
            <div className="flex items-center gap-4">
                <button
                    onClick={() => navigate(-1)}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stroke bg-white text-bodydark2 transition-colors hover:bg-gray-100 hover:text-primary dark:border-strokedark dark:bg-boxdark dark:text-gray-400 dark:hover:bg-meta-4"
                >
                    <BsArrowLeft size={18} />
                </button>
                <h2 className="text-2xl font-bold text-black dark:text-white">Request Appointment</h2>
            </div>

            <div className="flex flex-col items-center justify-center rounded-2xl border border-stroke bg-white p-12 shadow-sm dark:border-strokedark dark:bg-boxdark">
                <div className="rounded-full bg-primary/10 p-6 text-primary">
                    <BsCalendar2Check size={48} />
                </div>
                <h3 className="mt-4 text-xl font-semibold text-black dark:text-white">Appointment Form Coming Soon</h3>
                <p className="mt-2 text-body dark:text-gray-400 text-center max-w-md">
                    This is a placeholder for the appointment creation form. 
                    You can integrate your logic here.
                </p>
                <button
                    onClick={() => navigate(-1)}
                    className="mt-6 rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-white transition hover:bg-primary/90"
                >
                    Go Back
                </button>
            </div>
        </div>
    );
};

export default AddAppointmentPage;