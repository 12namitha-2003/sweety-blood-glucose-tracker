
"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { getUser } from "@/utils/auth";

export default function PersonalInformationSection() {
  const user = getUser();

  const name = user?.name || "User";
  const email = user?.email || "No email available";

  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <Card className="border border-gray-200 p-5 sm:p-6 lg:p-7 dark:border-gray-700">
      <h2 className="text-base font-semibold text-gray-800 sm:text-lg dark:text-white/90">
        Personal Information
      </h2>

      <div className="mt-6 flex items-center gap-4">
        <Avatar className="size-16">
          <AvatarFallback className="bg-brand-500 text-xl font-semibold text-white">
            {initials}
          </AvatarFallback>
        </Avatar>

        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
            {name}
          </h3>

          <p className="text-sm text-gray-500">
            Registered User
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <div>
          <p className="text-sm text-gray-500">Full Name</p>
          <p className="mt-2 font-medium text-gray-800 dark:text-white">
            {name}
          </p>
        </div>

        <div>
          <p className="text-sm text-gray-500">Email Address</p>
          <p className="mt-2 font-medium text-gray-800 dark:text-white">
            {email}
          </p>
        </div>
      </div>
    </Card>
  );
}
