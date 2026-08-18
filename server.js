const express = require("express");
const swaggerUi = require("swagger-ui-express");
const swaggerJsdoc = require("swagger-jsdoc");
const { Pool } = require("pg");
require("dotenv").config();

const app = express();
app.use(express.json());

const swaggerOptions = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "Employee API",
            version: "1.0.0",
            description: "Swagger documentation for the employee management service"
        },
        servers: [
            {
                url: `http://localhost:${process.env.PORT || 3000}`
            }
        ],
        components: {
            schemas: {
                Employee: {
                    type: "object",
                    required: ["name", "email", "department", "salary"],
                    properties: {
                        id: {
                            type: "integer",
                            example: 1
                        },
                        name: {
                            type: "string",
                            example: "Chethan"
                        },
                        email: {
                            type: "string",
                            format: "email",
                            example: "chethan@example.com"
                        },
                        department: {
                            type: "string",
                            example: "Engineering"
                        },
                        salary: {
                            type: "number",
                            example: 100000
                        }
                    }
                },
                EmployeeInput: {
                    type: "object",
                    required: ["name", "email", "department", "salary"],
                    properties: {
                        name: {
                            type: "string",
                            example: "Chethan"
                        },
                        email: {
                            type: "string",
                            format: "email",
                            example: "chethan@example.com"
                        },
                        department: {
                            type: "string",
                            example: "Engineering"
                        },
                        salary: {
                            type: "number",
                            example: 100000
                        }
                    }
                }
            }
        }
    },
    apis: ["./server.js"]
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

app.use((req, res, next) => {
    const url = req.originalUrl || req.url || "";
    const normalized = url.replace(/(?:%E2%80%9D|”)+$/g, "");

    if (normalized !== url && normalized.startsWith("/api-docs")) {
        return res.redirect(301, normalized);
    }

    next();
});

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

const pool = new Pool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 5432),
    database: process.env.DB_NAME || "employee_db",
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "YourNewPassword123!"
});

async function initializeDatabase() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS employees (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(150) NOT NULL UNIQUE,
                department VARCHAR(100) NOT NULL,
                salary NUMERIC(10, 2) NOT NULL
            )
        `);

        const { rowCount } = await pool.query("SELECT * FROM employees");

        if (rowCount === 0) {
            await pool.query(`
                INSERT INTO employees (name, email, department, salary)
                VALUES
                    ('Chethan', 'chethan@example.com', 'Engineering', 100000),
                    ('Rahul', 'rahul@example.com', 'QA', 80000)
            `);
        }

        console.log("Database initialized successfully");
    } catch (error) {
        console.error("Database initialization failed:", error);
        process.exit(1);
    }
}

/**
 * @openapi
 * /employees:
 *   get:
 *     summary: Get all employees
 *     tags: [Employees]
 *     responses:
 *       200:
 *         description: A list of employees
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Employee'
 *       500:
 *         description: Server error
 */
app.get("/employees", async (req, res) => {
    try {
        const result = await pool.query("SELECT * FROM employees ORDER BY id");
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch employees", error: error.message });
    }
});

/**
 * @openapi
 * /employees/{id}:
 *   get:
 *     summary: Get employee by ID
 *     tags: [Employees]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Employee ID
 *     responses:
 *       200:
 *         description: Employee record
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Employee'
 *       404:
 *         description: Employee not found
 *       500:
 *         description: Server error
 */
app.get("/employees/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        const result = await pool.query("SELECT * FROM employees WHERE id = $1", [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Employee not found" });
        }

        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch employee", error: error.message });
    }
});

/**
 * @openapi
 * /employees:
 *   post:
 *     summary: Create a new employee
 *     tags: [Employees]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EmployeeInput'
 *     responses:
 *       201:
 *         description: Employee created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Employee'
 *       400:
 *         description: Invalid employee payload
 *       500:
 *         description: Server error
 */
app.post("/employees", async (req, res) => {
    try {
        const { name, email, department, salary } = req.body;

        if (!name || !email || !department || salary === undefined) {
            return res.status(400).json({ message: "Name, email, department, and salary are required" });
        }

        const result = await pool.query(
            "INSERT INTO employees (name, email, department, salary) VALUES ($1, $2, $3, $4) RETURNING *",
            [name, email, department, salary]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ message: "Failed to create employee", error: error.message });
    }
});

/**
 * @openapi
 * /employees/{id}:
 *   put:
 *     summary: Update an employee by ID
 *     tags: [Employees]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EmployeeInput'
 *     responses:
 *       200:
 *         description: Employee updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Employee'
 *       404:
 *         description: Employee not found
 *       500:
 *         description: Server error
 */
app.put("/employees/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { name, email, department, salary } = req.body;

        const result = await pool.query(
            "UPDATE employees SET name = $1, email = $2, department = $3, salary = $4 WHERE id = $5 RETURNING *",
            [name, email, department, salary, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Employee not found" });
        }

        res.json(result.rows[0]);
    } catch (error) {
        res.status(500).json({ message: "Failed to update employee", error: error.message });
    }
});

/**
 * @openapi
 * /employees/{id}:
 *   delete:
 *     summary: Delete an employee by ID
 *     tags: [Employees]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Employee deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 employee:
 *                   $ref: '#/components/schemas/Employee'
 *       404:
 *         description: Employee not found
 *       500:
 *         description: Server error
 */
app.delete("/employees/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        const result = await pool.query("DELETE FROM employees WHERE id = $1 RETURNING *", [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Employee not found" });
        }

        res.json({
            message: "Employee deleted",
            employee: result.rows[0]
        });
    } catch (error) {
        res.status(500).json({ message: "Failed to delete employee", error: error.message });
    }
});

const port = process.env.PORT || 3000;

app.listen(port, async () => {
    await initializeDatabase();
    console.log(`Server running on port ${port}`);
    console.log(`Swagger docs available at http://localhost:${port}/api-docs`);
});