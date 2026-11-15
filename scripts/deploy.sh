cd ..
scp -r client/dist/* barryonweb:/var/www/booksing/client/
scp -r services/books/dist/* barryonweb:/var/www/booksing/services/books/
scp services/books/package.json services/books/package-lock.json barryonweb:/var/www/booksing/services/books/
cd scripts
