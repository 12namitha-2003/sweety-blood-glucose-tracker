
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { PageMeta } from "@/components/shared/page-meta";
import PersonalInformationSection from "./personal-information";
import SecuritySection from "./security";

export default function ProfilePage() {
  return (
    <div>
      <PageMeta
        title="My Profile | Sweety"
        description="Manage your Sweety account."
      />

      <PageBreadcrumb pageTitle="Profile" />

      <div className="rounded-2xl border border-gray-200 bg-white p-5 lg:p-6 dark:border-gray-800 dark:bg-white/3">
        <h3 className="mb-5 text-lg font-semibold text-gray-800 lg:mb-7 dark:text-white/90">
          My Profile
        </h3>

        <div className="space-y-6">
          <PersonalInformationSection />
          <SecuritySection />
        </div>
      </div>
    </div>
  );
}
