CREATE TABLE book (
    id UUID PRIMARY KEY,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    image_path TEXT,
    notes TEXT,
    displayorder INT
);
