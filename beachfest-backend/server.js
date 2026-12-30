const express = require('express');
const cors = require('cors');
const pool = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ===============================
// GENERAL ROUTES
// ===============================

app.get('/', (req, res) => {
  res.json({
    message: 'Bienvenue dans BeachFest Manager API',
    status: 'Backend fonctionne correctement'
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'BeachFest Backend is running!'
  });
});

// ===============================
// PARTICIPANTS - GET
// ===============================

app.get('/api/participants', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM public.participants ORDER BY id DESC'
    );

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération'
    });
  }
});

// GET - Tous les participants (réservations admin + inscriptions publiques)
app.get('/api/participants/all', async (req, res) => {
  try {
    console.log('PARTICIPANTS ALL ROUTE - VERSION 2');
    const result = await pool.query(`
      SELECT *
      FROM (
        SELECT
          id,
          full_name,
          email,
          phone,
          reservation_type,
          reservation_name,
          TO_CHAR(reservation_date, 'YYYY-MM-DD') AS reservation_date,
          number_of_guests,
          total_price,
          CASE
            WHEN status = 'Confirmé' THEN 'Confirmée'
            ELSE status
          END AS status,
          'admin' AS source
        FROM public.participants

        UNION ALL

        SELECT
          -r.id AS id,
          r.full_name,
          r.email,
          r.phone,
          'Festival' AS reservation_type,
          COALESCE(
            STRING_AGG(rs.selection_name, ', ' ORDER BY rs.id),
            'Festival'
          ) AS reservation_name,
          TO_CHAR(r.created_at, 'YYYY-MM-DD') AS reservation_date,
          r.number_of_people AS number_of_guests,
          r.total_price AS total_price,
          CASE
            WHEN r.status = 'Confirmé' THEN 'Confirmée'
            ELSE r.status
          END AS status,
          'site' AS source
        FROM public.registrations r
        LEFT JOIN public.registration_selections rs
          ON rs.registration_id = r.id
        GROUP BY r.id
      ) AS all_participants
      ORDER BY reservation_date DESC, id DESC
    `);

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });

  } catch (error) {
    console.error('Erreur GET all participants:', error);

    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des participants'
    });
  }
});


// ===============================
// PARTICIPANTS - POST
// ===============================

app.post('/api/participants', async (req, res) => {
  try {
    const {
      full_name,
      email,
      phone,
      number_of_guests,
      reservation_type,
      reservation_name,
      reservation_date,
      total_price,
      status
    } = req.body;

    if (!full_name || !email || !phone ||
        !reservation_type || !reservation_name ||
        !reservation_date) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez remplir tous les champs obligatoires'
      });
    }

    const guests = Number(number_of_guests ?? 1);
    const price = Number(total_price ?? 0);

    if (!Number.isInteger(guests) || guests < 1 ||
        !Number.isFinite(price) || price < 0) {
      return res.status(400).json({
        success: false,
        message: 'Nombre de personnes ou prix invalide'
      });
    }

    const result = await pool.query(
      `INSERT INTO public.participants
      (full_name, email, phone, number_of_guests,
       reservation_type, reservation_name, reservation_date,
       total_price, status)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      RETURNING *`,
      [
        full_name.trim(),
        email.trim(),
        phone.trim(),
        guests,
        reservation_type,
        reservation_name.trim(),
        reservation_date,
        price,
        status || 'En attente'
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Réservation ajoutée avec succès',
      data: result.rows[0]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l’ajout'
    });
  }
});

// ===============================
// PARTICIPANTS - PUT
// ===============================

app.put('/api/participants/:id', async (req, res) => {
  try {
    const {
      full_name, email, phone, number_of_guests,
      reservation_type, reservation_name,
      reservation_date, total_price, status
    } = req.body;

    const result = await pool.query(
      `UPDATE public.participants SET
       full_name=$1, email=$2, phone=$3,
       number_of_guests=$4, reservation_type=$5,
       reservation_name=$6, reservation_date=$7,
       total_price=$8, status=$9
       WHERE id=$10 RETURNING *`,
      [
        full_name, email, phone, Number(number_of_guests),
        reservation_type, reservation_name,
        reservation_date, Number(total_price), status,
        req.params.id
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Réservation introuvable'
      });
    }

    res.json({
      success: true,
      message: 'Réservation modifiée',
      data: result.rows[0]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification'
    });
  }
});

// ===============================
// PARTICIPANTS - DELETE
// ===============================

app.delete('/api/participants/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM public.participants WHERE id=$1 RETURNING *',
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Réservation introuvable'
      });
    }

    res.json({
      success: true,
      message: 'Réservation supprimée'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression'
    });
  }
});

// ===============================
// STAFF - GET
// ===============================

app.get('/api/staff', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM public.staff ORDER BY id DESC'
    );

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des employés'
    });
  }
});

// ===============================
// STAFF - POST
// ===============================
app.post('/api/staff', async (req, res) => {
  try {
    const { name, position, phone, salary, status } = req.body;

    if (!name?.trim() || !position?.trim() || !phone?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez remplir les champs obligatoires'
      });
    }

    const employeeSalary = Number(salary);

    if (!Number.isFinite(employeeSalary) || employeeSalary <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Salaire invalide'
      });
    }

    const result = await pool.query(
      `INSERT INTO public.staff
       (name, position, phone, salary, status)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        name.trim(),
        position.trim(),
        phone.trim(),
        employeeSalary,
        status || 'Disponible'
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Employé ajouté avec succès',
      data: result.rows[0]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l’ajout de l’employé'
    });
  }
});

// ===============================
// STAFF - PUT
// ===============================

app.put('/api/staff/:id', async (req, res) => {
  try {
    const { name, position, phone, salary, status } = req.body;

    if (!name?.trim() || !position?.trim() || !phone?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez remplir les champs obligatoires'
      });
    }

    const employeeSalary = Number(salary);

    if (!Number.isFinite(employeeSalary) || employeeSalary <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Salaire invalide'
      });
    }

    const result = await pool.query(
      `UPDATE public.staff SET
       name=$1, position=$2, phone=$3,
       salary=$4, status=$5
       WHERE id=$6
       RETURNING *`,
      [
        name.trim(),
        position.trim(),
        phone.trim(),
        employeeSalary,
        status || 'Disponible',
        req.params.id
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Employé introuvable'
      });
    }

    res.json({
      success: true,
      message: 'Employé modifié avec succès',
      data: result.rows[0]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification'
    });
  }
});

// ===============================
// STAFF - DELETE
// ===============================

app.delete('/api/staff/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM public.staff WHERE id=$1 RETURNING *',
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Employé introuvable'
      });
    }

    res.json({
      success: true,
      message: 'Employé supprimé avec succès'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression'
    });
  }
});

// ===============================
// START SERVER
// ===============================

// =====================================
// STOCK - GESTION DES PRODUITS
// =====================================

// Afficher tous les produits
app.get('/api/stock', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM public.stock ORDER BY id DESC'
    );

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('Erreur GET stock:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des produits'
    });
  }
});

// Ajouter un produit
app.post('/api/stock', async (req, res) => {
  try {
    const { name, category, quantity, price } = req.body;

    if (
      !name?.trim() ||
      !category ||
      quantity === undefined ||
      price === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez remplir tous les champs'
      });
    }

    const qty = Number(quantity);
    const productPrice = Number(price);

    if (
      !Number.isInteger(qty) ||
      qty < 0 ||
      !Number.isFinite(productPrice) ||
      productPrice < 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Quantité ou prix invalide'
      });
    }

    const status = qty <= 10 ? 'Stock faible' : 'Disponible';

    const result = await pool.query(
      `INSERT INTO public.stock
       (name, category, quantity, price, status)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [name.trim(), category, qty, productPrice, status]
    );

    res.status(201).json({
      success: true,
      message: 'Produit ajouté avec succès',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Erreur POST stock:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l’ajout du produit'
    });
  }
});

// Modifier un produit
app.put('/api/stock/:id', async (req, res) => {
  try {
    const { name, category, quantity, price } = req.body;

    if (
      !name?.trim() ||
      !category ||
      quantity === undefined ||
      price === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez remplir tous les champs'
      });
    }

    const qty = Number(quantity);
    const productPrice = Number(price);

    if (
      !Number.isInteger(qty) ||
      qty < 0 ||
      !Number.isFinite(productPrice) ||
      productPrice < 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Quantité ou prix invalide'
      });
    }

    const status = qty <= 10 ? 'Stock faible' : 'Disponible';

    const result = await pool.query(
      `UPDATE public.stock
       SET name = $1,
           category = $2,
           quantity = $3,
           price = $4,
           status = $5
       WHERE id = $6
       RETURNING *`,
      [name.trim(), category, qty, productPrice, status, req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Produit introuvable'
      });
    }

    res.json({
      success: true,
      message: 'Produit modifié avec succès',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Erreur PUT stock:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification'
    });
  }
});

// Supprimer un produit
app.delete('/api/stock/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM public.stock WHERE id = $1 RETURNING *',
      [req.params.id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Produit introuvable'
      });
    }

    res.json({
      success: true,
      message: 'Produit supprimé avec succès'
    });
  } catch (error) {
    console.error('Erreur DELETE stock:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression'
    });
  }
});
// ========================================
// RESTAURANT - GESTION DES PLATS
// ========================================

// GET - Afficher tous les plats
app.get('/api/restaurant', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM public.restaurant_items ORDER BY id DESC'
    );

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('Erreur GET restaurant:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des plats'
    });
  }
});

// POST - Ajouter un plat
app.post('/api/restaurant', async (req, res) => {
  try {
    const { name, category, price, available } = req.body;

    if (!name?.trim() || !category || Number(price) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez remplir tous les champs correctement'
      });
    }

    const result = await pool.query(
      `INSERT INTO public.restaurant_items
       (name, category, price, available)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name.trim(), category, Number(price), available ?? true]
    );

    res.status(201).json({
      success: true,
      message: 'Plat ajouté avec succès',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Erreur POST restaurant:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l’ajout du plat'
    });
  }
});

// PUT - Modifier un plat
app.put('/api/restaurant/:id', async (req, res) => {
  try {
    const { name, category, price, available } = req.body;

    const result = await pool.query(
      `UPDATE public.restaurant_items
       SET name=$1, category=$2, price=$3, available=$4
       WHERE id=$5
       RETURNING *`,
      [name, category, Number(price), available, req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Plat introuvable'
      });
    }

    res.json({
      success: true,
      message: 'Plat modifié avec succès',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Erreur PUT restaurant:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification'
    });
  }
});

// DELETE - Supprimer un plat
app.delete('/api/restaurant/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM public.restaurant_items WHERE id=$1 RETURNING *',
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Plat introuvable'
      });
    }

    res.json({
      success: true,
      message: 'Plat supprimé avec succès'
    });
  } catch (error) {
    console.error('Erreur DELETE restaurant:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression'
    });
  }
});
// =====================================
// BAR - GESTION DES PRODUITS
// =====================================

// GET - Afficher tous les produits
app.get('/api/bar', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM public.bar_items ORDER BY id DESC'
    );

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('Erreur GET bar:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des produits'
    });
  }
});

// POST - Ajouter un produit
app.post('/api/bar', async (req, res) => {
  try {
    const { name, category, price, available } = req.body;

    if (!name?.trim() || !category || !Number.isFinite(Number(price)) || Number(price) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez remplir correctement tous les champs'
      });
    }

    const result = await pool.query(
      `INSERT INTO public.bar_items
       (name, category, price, available)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name.trim(), category, Number(price), available ?? true]
    );

    res.status(201).json({
      success: true,
      message: 'Produit ajouté avec succès',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Erreur POST bar:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l’ajout'
    });
  }
});

// PUT - Modifier un produit
app.put('/api/bar/:id', async (req, res) => {
  try {
    const { name, category, price, available } = req.body;

    const result = await pool.query(
      `UPDATE public.bar_items
       SET name=$1, category=$2, price=$3, available=$4
       WHERE id=$5
       RETURNING *`,
      [name, category, Number(price), available, req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Produit introuvable'
      });
    }

    res.json({
      success: true,
      message: 'Produit modifié avec succès',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Erreur PUT bar:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification'
    });
  }
});

// DELETE - Supprimer un produit
app.delete('/api/bar/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM public.bar_items WHERE id=$1 RETURNING *',
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Produit introuvable'
      });
    }

    res.json({
      success: true,
      message: 'Produit supprimé avec succès'
    });
  } catch (error) {
    console.error('Erreur DELETE bar:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression'
    });
  }
});

// ======================================
// ACTIVITIES - GESTION DES ACTIVITES
// ======================================

// GET - Afficher toutes les activités
app.get('/api/activities', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM public.activities ORDER BY id DESC'
    );

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('Erreur GET activities:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des activités'
    });
  }
});

// POST - Ajouter une activité
app.post('/api/activities', async (req, res) => {
  try {
    const {
      name, category, date, startTime, endTime,
      price, capacity, participants
    } = req.body;

    const numericPrice = Number(price);
    const numericCapacity = Number(capacity);
    const numericParticipants = Number(participants);

    if (
      !name?.trim() || !category || !date ||
      !startTime || !endTime ||
      !Number.isFinite(numericPrice) || numericPrice < 0 ||
      !Number.isInteger(numericCapacity) || numericCapacity <= 0 ||
      !Number.isInteger(numericParticipants) ||
      numericParticipants < 0 ||
      numericParticipants > numericCapacity ||
      endTime <= startTime
    ) {
      return res.status(400).json({
        success: false,
        message: 'Données invalides'
      });
    }

    const status = numericParticipants >= numericCapacity
      ? 'Complet'
      : 'Disponible';

    const result = await pool.query(
      `INSERT INTO public.activities
       (name, category, activity_date, start_time, end_time,
        price, capacity, participants, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`,
      [
        name.trim(), category, date, startTime, endTime,
        numericPrice, numericCapacity, numericParticipants, status
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Activité ajoutée avec succès',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Erreur POST activities:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l’ajout'
    });
  }
});

// PUT - Modifier une activité
app.put('/api/activities/:id', async (req, res) => {
  try {
    const {
      name, category, date, startTime, endTime,
      price, capacity, participants
    } = req.body;

    const numericPrice = Number(price);
    const numericCapacity = Number(capacity);
    const numericParticipants = Number(participants);

    if (
      !name?.trim() || !category || !date ||
      !startTime || !endTime ||
      !Number.isFinite(numericPrice) || numericPrice < 0 ||
      !Number.isInteger(numericCapacity) || numericCapacity <= 0 ||
      !Number.isInteger(numericParticipants) ||
      numericParticipants < 0 ||
      numericParticipants > numericCapacity ||
      endTime <= startTime
    ) {
      return res.status(400).json({
        success: false,
        message: 'Données invalides'
      });
    }

    const status = numericParticipants >= numericCapacity
      ? 'Complet'
      : 'Disponible';

    const result = await pool.query(
      `UPDATE public.activities SET
       name=$1, category=$2, activity_date=$3,
       start_time=$4, end_time=$5, price=$6,
       capacity=$7, participants=$8, status=$9
       WHERE id=$10 RETURNING *`,
      [
        name.trim(), category, date, startTime, endTime,
        numericPrice, numericCapacity, numericParticipants,
        status, req.params.id
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Activité introuvable'
      });
    }

    res.json({
      success: true,
      message: 'Activité modifiée avec succès',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Erreur PUT activities:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification'
    });
  }
});

// DELETE - Supprimer une activité
app.delete('/api/activities/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM public.activities WHERE id=$1 RETURNING *',
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Activité introuvable'
      });
    }

    res.json({
      success: true,
      message: 'Activité supprimée avec succès'
    });
  } catch (error) {
    console.error('Erreur DELETE activities:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression'
    });
  }
});

// ==========================================
// MOVIE NIGHT - GESTION DES FILMS
// ==========================================

// GET - Afficher tous les films
app.get('/api/movies', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM public.movies ORDER BY id DESC'
    );

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('Erreur GET movies:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des films'
    });
  }
});

// POST - Ajouter un film
app.post('/api/movies', async (req, res) => {
  try {
    const {
      title, genre, duration, movie_date, start_time,
      price, capacity, participants, poster
    } = req.body;

    const numericDuration = Number(duration);
    const numericPrice = Number(price);
    const numericCapacity = Number(capacity);
    const numericParticipants = Number(participants);

    if (
      !title?.trim() ||
      !genre ||
      !movie_date ||
      !start_time ||
      !Number.isInteger(numericDuration) || numericDuration <= 0 ||
      !Number.isFinite(numericPrice) || numericPrice < 0 ||
      !Number.isInteger(numericCapacity) || numericCapacity <= 0 ||
      !Number.isInteger(numericParticipants) ||
      numericParticipants < 0 ||
      numericParticipants > numericCapacity
    ) {
      return res.status(400).json({
        success: false,
        message: 'Données invalides'
      });
    }

    const status = numericParticipants >= numericCapacity
      ? 'Complet'
      : 'Disponible';

    const result = await pool.query(
      `INSERT INTO public.movies
      (title, genre, duration, movie_date, start_time,
       price, capacity, participants, status, poster)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      RETURNING *`,
      [
        title.trim(), genre, numericDuration, movie_date,
        start_time, numericPrice, numericCapacity,
        numericParticipants, status, poster || ''
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Film ajouté avec succès',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Erreur POST movies:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l’ajout du film'
    });
  }
});

// PUT - Modifier un film
app.put('/api/movies/:id', async (req, res) => {
  try {
    const {
      title, genre, duration, movie_date, start_time,
      price, capacity, participants, poster
    } = req.body;

    const numericDuration = Number(duration);
    const numericPrice = Number(price);
    const numericCapacity = Number(capacity);
    const numericParticipants = Number(participants);

    if (
      !title?.trim() ||
      !genre ||
      !movie_date ||
      !start_time ||
      !Number.isInteger(numericDuration) || numericDuration <= 0 ||
      !Number.isFinite(numericPrice) || numericPrice < 0 ||
      !Number.isInteger(numericCapacity) || numericCapacity <= 0 ||
      !Number.isInteger(numericParticipants) ||
      numericParticipants < 0 ||
      numericParticipants > numericCapacity
    ) {
      return res.status(400).json({
        success: false,
        message: 'Données invalides'
      });
    }

    const status = numericParticipants >= numericCapacity
      ? 'Complet'
      : 'Disponible';

    const result = await pool.query(
      `UPDATE public.movies SET
       title=$1, genre=$2, duration=$3, movie_date=$4,
       start_time=$5, price=$6, capacity=$7,
       participants=$8, status=$9, poster=$10
       WHERE id=$11
       RETURNING *`,
      [
        title.trim(), genre, numericDuration, movie_date,
        start_time, numericPrice, numericCapacity,
        numericParticipants, status, poster || '',
        req.params.id
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Film introuvable'
      });
    }

    res.json({
      success: true,
      message: 'Film modifié avec succès',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Erreur PUT movies:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification du film'
    });
  }
});

// DELETE - Supprimer un film
app.delete('/api/movies/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM public.movies WHERE id=$1 RETURNING *',
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Film introuvable'
      });
    }

    res.json({
      success: true,
      message: 'Film supprimé avec succès'
    });
  } catch (error) {
    console.error('Erreur DELETE movies:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du film'
    });
  }
});

// POST - Inscription publique au BeachFest
app.post('/api/registrations', async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    const {
      fullName,
      email,
      phone,
      numberOfPeople,
      selections,
      movieId
    } = req.body;

    const people = Number(numberOfPeople);

    // Vérification des informations
    if (
      !fullName?.trim() ||
      !email?.trim() ||
      !phone?.trim() ||
      !Number.isInteger(people) ||
      people < 1 ||
      !Array.isArray(selections) ||
      selections.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez vérifier les informations du formulaire.'
      });
    }

    const selected = [...new Set(selections)];

    const allowedSelections = ['concert', 'movie-night', 'restaurant', 'bar'];

    const activityIds = [];

    for (const item of selected) {
      if (allowedSelections.includes(item)) {
        continue;
      }

      const match = /^activity-(\d+)$/.exec(item);

      if (!match) {
        return res.status(400).json({
          success: false,
          message: 'Sélection invalide.'
        });
      }

      activityIds.push(Number(match[1]));
    }

    if (movieId && !selected.includes('movie-night')) {
      return res.status(400).json({
        success: false,
        message: 'Veuillez sélectionner Movie Night.'
      });
    }

    client = await pool.connect();
    await client.query('BEGIN');
    transactionStarted = true;

    // Vérifier les activités, les places disponibles et récupérer leurs prix
    const activitiesData = [];

    for (const id of activityIds) {
      const result = await client.query(
        `SELECT id, name, capacity, participants, price
         FROM public.activities
         WHERE id = $1
         FOR UPDATE`,
        [id]
      );

      if (result.rowCount === 0) {
        throw new Error('Une activité sélectionnée est introuvable.');
      }

      const activity = result.rows[0];
      const remaining =
        Number(activity.capacity) - Number(activity.participants);

      if (remaining < people) {
        throw new Error(
          `Places insuffisantes pour ${activity.name}.`
        );
      }

      const activityPrice = Number(activity.price);
      if (!Number.isFinite(activityPrice) || activityPrice < 0) {
        throw new Error(`Prix invalide pour ${activity.name}.`);
      }

      activitiesData.push(activity);
    }

    // Vérifier le film si un film est choisi et récupérer son prix
    let movie = null;

    if (selected.includes('movie-night') && movieId) {
      const result = await client.query(
        `SELECT id, title, capacity, participants, price
         FROM public.movies
         WHERE id = $1
         FOR UPDATE`,
        [movieId]
      );

      if (result.rowCount === 0) {
        throw new Error('Film introuvable.');
      }

      movie = result.rows[0];

      const remaining =
        Number(movie.capacity) - Number(movie.participants);

      if (remaining < people) {
        throw new Error(
          `Places insuffisantes pour le film ${movie.title}.`
        );
      }

      const moviePrice = Number(movie.price);
      if (!Number.isFinite(moviePrice) || moviePrice < 0) {
        throw new Error('Prix du film invalide.');
      }
    }

    // Calculer le prix total par personne puis pour tous les participants
    let pricePerPerson = 0;

    for (const activity of activitiesData) {
      pricePerPerson += Number(activity.price);
    }

    if (movie) {
      pricePerPerson += Number(movie.price);
    }

    const totalPrice = Number((pricePerPerson * people).toFixed(2));
    console.log('========== PRICE DEBUG ==========');
    console.log('People:', people);
    console.log('Movie:', movie);
    console.log('Activities:', activitiesData);
    console.log('Price per person:', pricePerPerson);
    console.log('TOTAL PRICE:', totalPrice);
    console.log('=================================');

    // Créer l'inscription avec le prix total calculé
    const registrationResult = await client.query(
      `INSERT INTO public.registrations
       (full_name, email, phone, number_of_people, status, total_price)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        fullName.trim(),
        email.trim(),
        phone.trim(),
        people,
        'Confirmé',
        totalPrice
      ]
    );

    const registration = registrationResult.rows[0];

    // Enregistrer les choix généraux
    for (const item of selected) {
      if (item === 'movie-night') {
        await client.query(
          `INSERT INTO public.registration_selections
           (registration_id, selection_type, movie_id, selection_name)
           VALUES ($1, 'movie', $2, $3)`,
          [
            registration.id,
            movie ? movie.id : null,
            movie ? `Movie Night - ${movie.title}` : 'Movie Night'
          ]
        );
      }

      if (item === 'concert' || item === 'restaurant' || item === 'bar') {
        const names = {
          concert: 'Concert',
          restaurant: 'Restaurant',
          bar: 'Bar'
        };

        await client.query(
          `INSERT INTO public.registration_selections
           (registration_id, selection_type, selection_name)
           VALUES ($1, $2, $3)`,
          [registration.id, item, names[item]]
        );
      }
    }

    // Enregistrer les activités et mettre à jour leurs compteurs
    for (const activity of activitiesData) {
      await client.query(
        `INSERT INTO public.registration_selections
         (registration_id, selection_type, activity_id, selection_name)
         VALUES ($1, 'activity', $2, $3)`,
        [registration.id, activity.id, activity.name]
      );

      const newCount = Number(activity.participants) + people;

      await client.query(
        `UPDATE public.activities
         SET participants = $1,
             status = CASE
               WHEN $1 >= capacity THEN 'Complet'
               ELSE 'Disponible'
             END
         WHERE id = $2`,
        [newCount, activity.id]
      );
    }

    // Mettre à jour le compteur du film choisi
    if (movie) {
      const newCount = Number(movie.participants) + people;

      await client.query(
        `UPDATE public.movies
         SET participants = $1,
             status = CASE
               WHEN $1 >= capacity THEN 'Complet'
               ELSE 'Disponible'
             END
         WHERE id = $2`,
        [newCount, movie.id]
      );
    }

    await client.query('COMMIT');
    console.log('✅ TRANSACTION COMMITTED');
    transactionStarted = false;

    return res.status(201).json({
      success: true,
      message: 'Inscription effectuée avec succès !',
      data: registration,
      totalPrice
    });

  } catch (error) {
    if (client && transactionStarted) {
      await client.query('ROLLBACK');
      transactionStarted = false;
    }

    console.error('Erreur inscription publique:', error);
    console.error('❌ INSCRIPTION FAILED');

    return res.status(400).json({
      success: false,
      message: error.message || 'Erreur lors de l’inscription.'
    });

  } finally {
    if (client) {
      client.release();
    }
  }
});

app.listen(PORT, () => {
  console.log(`BeachFest Backend running on http://localhost:${PORT}`);
});
