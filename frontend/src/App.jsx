import { useState } from 'react';

import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Marquee from './components/Marquee';
import FeaturedProducts from './components/FeaturedProducts';
import Collection from './components/Collection';
import Testimonials from './components/Testimonials';
import Newsletter from './components/Newsletter';
import Footer from './components/Footer';
import AdminPanel_login from './admin/AdminPanel_login';
import { PageLoader } from './components/PageLoader';
import { AlertProvider } from './components/AlertContext';

export default function App() {
  const [pathname] = useState(() => window.location.pathname.replace(/\/+$/, '') || '/');
  const isAdmin = pathname === '/admin';

  return (
    <AlertProvider>
      <PageLoader subtitle={isAdmin ? 'Studio Admin' : 'Luxury Fashion'} />
      {isAdmin ? (
        <AdminPanel_login />
      ) : (
        <>
          <Navbar />
          <main>
            <Hero />
            <Marquee />
            <FeaturedProducts />
            <Collection />
            <Testimonials />
            <Newsletter />
          </main>
          <Footer />
        </>
      )}
    </AlertProvider>
  );
}
