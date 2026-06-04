import { chromium } from 'playwright';

const BASE = 'http://localhost:5174';
const DIR = 'C:/Users/52951/escuela_tecnica_34/screenshots';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

  // 1. Login page
  await page.goto(`${BASE}/login`);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${DIR}/01-login.png`, fullPage: false });
  console.log('1/9 Login captured');

  // Login as Admin via localStorage
  await page.evaluate(() => {
    const adminUser = {
      id_usuario: 1,
      nombre: 'Admin',
      apellido: 'Sistema',
      email: 'admin@est34.edu.mx',
      rol: { nombre_rol: 'Administrador' }
    };
    localStorage.setItem('usuario', JSON.stringify(adminUser));
  });
  await page.goto(`${BASE}/dashboard`);
  await page.waitForTimeout(2000);

  // 2. Dashboard
  await page.screenshot({ path: `${DIR}/02-dashboard.png`, fullPage: false });
  console.log('2/9 Dashboard captured');

  // 3. Alumnos
  await page.goto(`${BASE}/alumnos`);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${DIR}/03-alumnos.png`, fullPage: false });
  console.log('3/9 Alumnos captured');

  // 4. Alumnos modal - click the main "Agregar Alumno" button (the big green one in content)
  try {
    const addBtn = page.locator('button.bg-\\[\\#1B4332\\]').first();
    await addBtn.waitFor({ state: 'visible', timeout: 5000 });
    await addBtn.click();
    await page.waitForTimeout(1500);

    // Fill only text inputs safely
    const modalOverlay = page.locator('.modal-overlay').first();
    await modalOverlay.waitFor({ state: 'visible', timeout: 3000 });

    // Fill nombre using type="text" inputs only
    const textInputs = modalOverlay.locator('input[type="text"]');
    const count = await textInputs.count();
    console.log(`  Found ${count} text inputs in modal`);
    if (count >= 1) await textInputs.nth(0).fill('1234');         // matricula
    if (count >= 2) await textInputs.nth(1).fill('Gabriel Pablo'); // nombre
    if (count >= 3) await textInputs.nth(2).fill('Martinez');      // ap paterno
    if (count >= 4) await textInputs.nth(3).fill('Lopez');         // ap materno
    await page.waitForTimeout(1000);

    await page.screenshot({ path: `${DIR}/04-alumnos-formulario.png`, fullPage: false });
    console.log('4/9 Alumnos form captured');

    // Close modal
    const cancelBtn = page.locator('button:has-text("Cancelar")').first();
    if (await cancelBtn.isVisible().catch(() => false)) await cancelBtn.click();
    await page.waitForTimeout(500);
  } catch (e) {
    console.log('4/9 Modal capture failed:', e.message);
  }

  // 5. Asistencia
  await page.goto(`${BASE}/asistencia`);
  await page.waitForTimeout(2000);
  await page.screenshot({ path: `${DIR}/05-asistencia.png`, fullPage: false });
  console.log('5/9 Asistencia captured');

  // 6. Calificaciones
  await page.goto(`${BASE}/calificaciones`);
  await page.waitForTimeout(2000);
  await page.screenshot({ path: `${DIR}/06-calificaciones.png`, fullPage: false });
  console.log('6/9 Calificaciones captured');

  // 7. IA - run the analysis and wait for results
  await page.goto(`${BASE}/ia`);
  await page.waitForTimeout(2000);
  try {
    const analyzeBtn = page.locator('button:has-text("Ejecutar Análisis")');
    await analyzeBtn.waitFor({ state: 'visible', timeout: 5000 });
    await analyzeBtn.click();
    console.log('  IA analysis started, waiting for results...');
    // Wait for "Ejecutar Análisis" button to reappear (means analysis finished)
    await page.locator('button:has-text("Ejecutar Análisis")').waitFor({ state: 'visible', timeout: 90000 });
    await page.waitForTimeout(1500);
  } catch (e) {
    console.log('  IA analysis wait failed:', e.message);
    await page.waitForTimeout(2000);
  }
  await page.screenshot({ path: `${DIR}/07-ia-modulo.png`, fullPage: false });
  console.log('7/9 IA module captured');

  // 8. Reportes
  await page.goto(`${BASE}/reportes`);
  await page.waitForTimeout(2000);
  await page.screenshot({ path: `${DIR}/08-reportes.png`, fullPage: false });
  console.log('8/9 Reportes captured');

  // 9. Sidebar visible
  await page.goto(`${BASE}/dashboard`);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${DIR}/09-sidebar.png`, clip: { x: 0, y: 0, width: 260, height: 900 } });
  console.log('9/9 Sidebar captured');

  await browser.close();
  console.log('Done! Screenshots saved in:', DIR);
})();
