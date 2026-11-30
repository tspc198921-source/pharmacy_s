// CI/CD for the pharmacy shop.
// Agent requirements: node 22, docker, kubectl, minikube (running), and access to the local Supabase DB.
pipeline {
  agent any

  environment {
    IMAGE        = "pharmacy-frontend:${env.BUILD_NUMBER}"
    SUPABASE_URL = 'http://127.0.0.1:54321'
    // Jenkins credentials (Manage Jenkins > Credentials):
    //   supabase-db-url          (secret text) e.g. postgresql://postgres:postgres@host.docker.internal:54322/postgres
    //   supabase-publishable-key (secret text)
    SUPABASE_DB_URL           = credentials('supabase-db-url')
    SUPABASE_PUBLISHABLE_KEY  = credentials('supabase-publishable-key')
  }

  options {
    timestamps()
    disableConcurrentBuilds()
  }

  stages {
    stage('Install tooling') {
      steps {
        sh 'npm ci'
      }
    }

    stage('Database migrations') {
      steps {
        // Applies any new files in supabase/migrations to the target DB.
        sh 'npx supabase db push --db-url "$SUPABASE_DB_URL" --include-all'
      }
    }

    stage('Frontend: lint & build') {
      when { expression { fileExists('frontend/package.json') } }
      steps {
        dir('frontend') {
          sh 'npm ci'
          sh 'npm run lint --if-present'
          sh 'npm test --if-present'
        }
      }
    }

    stage('Docker image') {
      when { expression { fileExists('frontend/package.json') } }
      steps {
        sh '''
          docker build -t "$IMAGE" \
            --build-arg VITE_SUPABASE_URL="$SUPABASE_URL" \
            --build-arg VITE_SUPABASE_PUBLISHABLE_KEY="$SUPABASE_PUBLISHABLE_KEY" \
            frontend
          minikube image load "$IMAGE"
        '''
      }
    }

    stage('Deploy to minikube') {
      when {
        allOf {
          branch 'main'
          expression { fileExists('frontend/package.json') }
        }
      }
      steps {
        sh '''
          kubectl apply -f k8s/frontend.yaml
          kubectl -n pharmacy set image deployment/pharmacy-frontend web="$IMAGE"
          kubectl -n pharmacy rollout status deployment/pharmacy-frontend --timeout=120s
        '''
      }
    }
  }

  post {
    success { echo "Deployed ${env.IMAGE}. Open: minikube service -n pharmacy pharmacy-frontend --url" }
    failure { echo 'Build failed - check the stage logs above.' }
  }
}
