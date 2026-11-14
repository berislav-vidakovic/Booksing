# Booksing

Application for managing Books, movies and TV Shows

# Project Plan


## 1. DB - Postgres
- Create DB with 1 table Book
- Add few book images into dedicated dir
- Create table: ID, Title, Author, ImagePath, Notes

## 2. Book Service - Node/Ts
- Build project in VSCode
- Connect to DB
- Expose API endpoints: getAllBooks (GET) and addBook (POST)
- Automate Linux deployment on push with CI/CD Github Action

## 3. API Gateway - Node/Ts
- Accept incoming requests
- Route to responsible service

## 4. Frontend - React/Ts
- On load Get - show all books in List
- Row double click - show book details in Readonly Book Form
- Add Book button - opens New Book Form to enter details

## 5. Nginx
- Configure frontend, API gateway, Books service
- Enable TLS with subdomain

## 6. Docker containerization

## 7. Testing

## 8. MCP Server - Node/Ts
- Tools: getAllBooks, addNewBook
- Deploy to Linux
- Make available in Claude Desktop
