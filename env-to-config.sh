#!/bin/sh

echo "window._env_ = {" > /usr/share/nginx/html/config.js
echo "  REACT_APP_FIREBASE_API_KEY: \"$REACT_APP_FIREBASE_API_KEY\"," >> /usr/share/nginx/html/config.js
echo "  REACT_APP_FIREBASE_AUTH_DOMAIN: \"$REACT_APP_FIREBASE_AUTH_DOMAIN\"," >> /usr/share/nginx/html/config.js
echo "  REACT_APP_FIREBASE_PROJECT_ID: \"$REACT_APP_FIREBASE_PROJECT_ID\"," >> /usr/share/nginx/html/config.js
echo "  REACT_APP_FIREBASE_STORAGE_BUCKET: \"$REACT_APP_FIREBASE_STORAGE_BUCKET\"," >> /usr/share/nginx/html/config.js
echo "  REACT_APP_FIREBASE_MESSAGING_SENDER_ID: \"$REACT_APP_FIREBASE_MESSAGING_SENDER_ID\"," >> /usr/share/nginx/html/config.js
echo "  REACT_APP_API_ENDPOINT: \"$REACT_APP_API_ENDPOINT\"," >> /usr/share/nginx/html/config.js
echo "  REACT_APP_SPLITPDF_API_ENDPOINT: \"$REACT_APP_SPLITPDF_API_ENDPOINT\"," >> /usr/share/nginx/html/config.js
echo "  REACT_APP_API_PARSER_AUTOMATION_ENDPOINT: \"$REACT_APP_API_PARSER_AUTOMATION_ENDPOINT\"" >> /usr/share/nginx/html/config.js
echo "};" >> /usr/share/nginx/html/config.js
