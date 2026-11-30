// Tailwind build config for admin.html (replaces the runtime cdn.tailwindcss.com script).
// Rebuild after changing classes in admin.html / admin.js:
//   cd 04_Frontend && npx tailwindcss@3 -c build/tailwind.config.js -i build/admin.input.css -o assets/css/admin-tailwind.css --minify
module.exports = {
  content: ['./admin.html', './assets/js/admin.js'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'primary': '#0F766E',
        'primary-hover': '#0B5E58',
        'secondary': '#0D9488',
        'medical-blue': '#1E40AF',
        'soft-blue': '#DBEAFE',
        'soft-mint': '#F0FDFA',
        'main-bg': '#F8FAFC',
        'surface': '#FFFFFF',
        'rail-bg': '#F1F5F9',
        'main-text': '#102A43',
        'secondary-text': '#64748B',
        'border-subtle': '#E2E8F0',
        'success': '#15803D',
        'success-soft': '#DCFCE7',
        'warning': '#B45309',
        'warning-soft': '#FEF3C7',
        'error': '#B91C1C',
        'error-soft': '#FEE2E2',
        'slate-teal': '#133238',
        'slate-teal-mid': '#184047',
        'slate-teal-deep': '#0F292E',
        'sidebar-accent': '#A8E1D9',
        'sidebar-muted': '#B8D0D1'
      },
      fontFamily: {
        'sans': ['Cairo', 'sans-serif']
      }
    }
  }
};
