export const metadata = {
  title: 'Corriente y Resistencia: Demostraci?n con Agua',
  description: 'Simulaci?n visual para entender c?mo la resistencia afecta la corriente usando la analog?a del agua.'
};

import '../styles/globals.css';

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
