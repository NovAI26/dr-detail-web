import { QuoteProvider } from './state/quote';
import { Nav } from './components/Nav';
import { Hero } from './components/Hero';
import { Trust } from './components/Trust';
import { CleanReveal } from './components/CleanReveal';
import { Ceramic } from './components/Ceramic';
import { Catalog } from './components/Catalog';
import { QuoteConfigurator } from './components/QuoteConfigurator';
import { FinalCTA, Footer, HexStrip, InstagramSection, MobileBar, Ticker, Toast, useReveal } from './components/Sections';

function Page() {
  useReveal();
  return (
    <>
      <a href="#main" className="skip">
        Saltar al contenido
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Ticker />
        <CleanReveal />
        <Ceramic />
        <Catalog />
        <HexStrip />
        <QuoteConfigurator />
        <Trust />
        <InstagramSection />
        <FinalCTA />
      </main>
      <Footer />
      <MobileBar />
      <Toast />
    </>
  );
}

export default function App() {
  return (
    <QuoteProvider>
      <Page />
    </QuoteProvider>
  );
}
