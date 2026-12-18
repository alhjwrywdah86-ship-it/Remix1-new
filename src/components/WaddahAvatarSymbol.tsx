import React, { useState } from "react";

interface WaddahAvatarSymbolProps {
  className?: string;
  borderColor?: string;
}

export default function WaddahAvatarSymbol({
  className = "w-10 h-10",
  borderColor = "border-[#EAB308]"
}: WaddahAvatarSymbolProps) {
  const [imgError, setImgError] = useState(false);
  const logoSrc = `${import.meta.env.BASE_URL}icon-192.png`;

  return (
    <div className={`relative rounded-full border-2 bg-[#0c2340] flex items-center justify-center overflow-hidden flex-shrink-0 shadow-md ${borderColor} ${className}`}>
      {!imgError ? (
        <img
          src={logoSrc}
          alt="شعار المعلم العربي المحترف - وضاح الزليل"
          className="w-full h-full object-cover rounded-full"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
        />
      ) : (
        <span className="text-[#C5A021] font-bold text-lg leading-none select-none">م</span>
      )}
    </div>
  );
}
