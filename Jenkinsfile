// CI/CD for the pharmacy shop - everything runs inside minikube.
// Jenkins (namespace jenkins) starts a throw-away agent pod per build:
//   node    -> supabase CLI: applies supabase/migrations to the in-cluster Postgres
//   kaniko  -> builds app images and pushes them to the minikube registry addon
//   kubectl -> deploys k8s/apps/<app>.yaml into namespace "pharmacy"
// Secrets come from k8s secret "pharmacy-ci" in namespace jenkins (see k8s/README.md).

def APPS = ['frontend', 'admin']   // folders with a Dockerfile; skipped until they exist

pipeline {
  agent {
    kubernetes {
      serviceAccount 'jenkins-agent'
      defaultContainer 'node'
      yaml '''
apiVersion: v1
kind: Pod
spec:
  containers:
    - name: node
      image: node:22-bookworm-slim
      command: ["sleep"]
      args: ["infinity"]
      envFrom:
        - secretRef:
            name: pharmacy-ci
    # one kaniko container per app: kaniko alters its own container FS, so it can only build once
    - name: kaniko-frontend
      image: gcr.io/kaniko-project/executor:v1.23.2-debug
      command: ["sleep"]
      args: ["infinity"]
      envFrom:
        - secretRef:
            name: pharmacy-ci
    - name: kaniko-admin
      image: gcr.io/kaniko-project/executor:v1.23.2-debug
      command: ["sleep"]
      args: ["infinity"]
      envFrom:
        - secretRef:
            name: pharmacy-ci
    - name: kubectl
      image: alpine/k8s:1.33.4
      command: ["sleep"]
      args: ["infinity"]
'''
    }
  }

  environment {
    PUSH_REGISTRY = 'registry.kube-system.svc.cluster.local:80'   // in-cluster registry addon
    PULL_REGISTRY = 'localhost:5000'                                // same registry, as seen by the node
    TAG           = "${env.BUILD_NUMBER}"
  }

  options {
    timestamps()
    disableConcurrentBuilds()
    buildDiscarder(logRotator(numToKeepStr: '20'))
  }

  stages {
    stage('Database migrations') {
      steps {
        sh 'npm ci --no-audit --no-fund'
        // shebang without -x so the DB URL (contains the password) is not echoed into the log
        sh '''#!/bin/sh -e
          npx supabase db push --db-url "$SUPABASE_DB_URL" --include-all --yes
        '''
      }
    }

    stage('Product photos') {
      when { expression { fileExists('supabase/seed-images/credits.json') } }
      steps {
        // Uploads seed photos to Supabase Storage and links them to products (idempotent).
        sh '''#!/bin/sh -e
          SUPABASE_API_URL=http://supabase-supabase-kong.supabase.svc.cluster.local:8000 \
          SUPABASE_PUBLIC_URL="$VITE_SUPABASE_URL" \
            node scripts/upload-medicine-images.mjs
        '''
      }
    }

    stage('Build images') {
      steps {
        script {
          def built = []
          for (app in APPS) {
            if (!fileExists("${app}/Dockerfile") || !fileExists("${app}/package.json")) {
              echo "Skipping ${app}: no app code yet"
              continue
            }
            container("kaniko-${app}") {
              sh """
                /kaniko/executor \
                  --context=dir://\$WORKSPACE/${app} \
                  --dockerfile=\$WORKSPACE/${app}/Dockerfile \
                  --destination=\$PUSH_REGISTRY/pharmacy-${app}:\$TAG \
                  --build-arg VITE_SUPABASE_URL=\$VITE_SUPABASE_URL \
                  --build-arg VITE_SUPABASE_PUBLISHABLE_KEY=\$VITE_SUPABASE_PUBLISHABLE_KEY \
                  --insecure --skip-tls-verify --cache=true --cache-repo=\$PUSH_REGISTRY/cache
              """
            }
            built << app
          }
          env.BUILT_APPS = built.join(' ')
        }
      }
    }

    stage('Deploy') {
      when { expression { env.BUILT_APPS?.trim() } }   // job only tracks main
      steps {
        container('kubectl') {
          sh '''
            for app in $BUILT_APPS; do
              sed "s|image: IMAGE|image: $PULL_REGISTRY/pharmacy-$app:$TAG|" k8s/apps/$app.yaml | kubectl apply -f -
              kubectl -n pharmacy rollout status deployment/pharmacy-$app --timeout=180s
            done
          '''
        }
      }
    }
  }

  post {
    success { echo "Done. Built: ${env.BUILT_APPS ?: 'nothing (migrations only)'}" }
  }
}
