async function testHealth() {
    try {
      const res = await fetch("http://localhost:3000/health");
  
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
  
      const data = await res.json();
  
      console.log("Health:", data);
    } catch (error) {
      console.error(error);
    }
  }
  
  testHealth();