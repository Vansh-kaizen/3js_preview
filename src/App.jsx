// src/App.jsx
import React from 'react';
// import SemicircleScene from './components/SemicircleScene';
import GlobeScene from './components/GlobeScene';
import StaticGlobeScene from './components/StaticGlobeScene';
import GlobeSceneee from './components/GlobeSceneee';
import SemiSphereSection from './components/SemiSphereSection';


function App() {
  return (
    <div className="w-full min-h-screen">
      {/* Semicircle Scene Section */}
      {/* <section className="w-full h-screen">
        <SemicircleScene />
      </section> */}
      
      {/* Globe Scene Section - Will fade in as semicircle scrolls out */}
      <section className="w-full h-screen">
        <SemiSphereSection />
        <StaticGlobeScene />
        {/* <GlobeScene /> */}
        <GlobeSceneee />
      </section>
      
    </div>
  );
}

export default App;