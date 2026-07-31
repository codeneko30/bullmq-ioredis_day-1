async function testGetUsers() {
    try {
      const res = await fetch("http://localhost:3000/api/users");
  
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
  
      const data = await res.json();
  
      console.log(data);
    } catch (error) {
      console.error(error);
    }
  }
  
  testGetUsers();