import js from '@eslint/js'
import globals from 'globals'
import react from 'eslint-plugin-react'
export default [{files:['**/*.{js,jsx}'],plugins:{react},languageOptions:{globals:{...globals.browser,...globals.node},parserOptions:{ecmaFeatures:{jsx:true}}},rules:{...js.configs.recommended.rules,'react/jsx-uses-vars':'error','react/jsx-no-undef':'error'}}]
