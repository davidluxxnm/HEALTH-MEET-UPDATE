import React from 'react';

export default function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-white px-4 py-6 text-center text-sm text-gray-500">
      <p>© {new Date().getFullYear()} HEALTH MEET. All rights reserved.</p>
    </footer>
  );
}
