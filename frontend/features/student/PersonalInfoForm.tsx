import React from "react";
import { PersonalInfo } from "../../types";

interface PersonalInfoFormProps {
  personalInfo: PersonalInfo;
  setPersonalInfo: React.Dispatch<React.SetStateAction<PersonalInfo>>;
}

const PersonalInfoForm: React.FC<PersonalInfoFormProps> = ({
  personalInfo,
  setPersonalInfo,
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPersonalInfo((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <section className="mb-12">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-3">
        1. Personal Information
      </h2>
      <div className="p-6 bg-gray-100 dark:bg-gray-900/50 rounded-xl border border-gray-200 dark:border-gray-700">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label
              htmlFor="firstNames"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              First name(s)
            </label>
            <input
              type="text"
              name="firstNames"
              id="firstNames"
              value={personalInfo.firstNames}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="John"
            />
          </div>
          <div>
            <label
              htmlFor="lastNames"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Last name(s)
            </label>
            <input
              type="text"
              name="lastNames"
              id="lastNames"
              value={personalInfo.lastNames}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Doe"
            />
          </div>
          <div>
            <label
              htmlFor="matriculationNo"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Matriculation No.
            </label>
            <input
              type="text"
              name="matriculationNo"
              id="matriculationNo"
              value={personalInfo.matriculationNo}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="01234567"
            />
          </div>
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Email Address
            </label>
            <input
              type="email"
              name="email"
              id="email"
              value={personalInfo.email}
              onChange={handleChange}
              className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="john.doe@example.com"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default PersonalInfoForm;
