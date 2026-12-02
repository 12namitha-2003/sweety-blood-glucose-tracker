
import UserDropdown from "@/components/shared/header/user-dropdown";

export default function AppHeader() {
  return (
    <header className="sticky top-0 z-50 flex w-full shrink-0 items-center justify-end border-b border-gray-200 bg-white px-5 py-4 dark:border-gray-800 dark:bg-gray-900 xl:px-6">
      <UserDropdown />
    </header>
  );
}
