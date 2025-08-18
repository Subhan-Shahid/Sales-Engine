const { supabase, getUser, signIn, signOut, getLeads, addLead, updateLeadStatus, closeLeadAsSale, verifySale, getSalesRepCommissions } = require('../src/lib/supabase')

async function testAuthentication() {
  console.log('=== Testing Authentication ===')
  
  // Test sign in
  const { data: { user }, error } = await signIn('test@example.com', 'password')
  if (error) {
    console.error('Sign in failed:', error.message)
    return
  }
  console.log('Signed in as:', user?.email)

  // Test get user
  const currentUser = await getUser()
  console.log('Current user:', currentUser?.email)

  // Test sign out
  await signOut()
  console.log('Signed out successfully')
}

async function testLeadsOperations() {
  console.log('\n=== Testing Leads Operations ===')
  
  // Add test lead
  const newLead = {
    name: 'Test Lead',
    email: 'testlead@example.com',
    phone: '1234567890',
    status: 'new',
    assigned_to: 'test-user-id'
  }
  
  const { data: lead, error: leadError } = await addLead(newLead)
  if (leadError) {
    console.error('Add lead failed:', leadError.message)
    return
  }
  console.log('Added lead:', lead)

  // Update lead status
  const { error: updateError } = await updateLeadStatus(lead[0].id, 'contacted')
  if (updateError) {
    console.error('Update lead failed:', updateError.message)
    return
  }
  console.log('Updated lead status to contacted')

  // Get leads
  const { data: leads } = await getLeads('test-user-id')
  console.log('Retrieved leads:', leads)
}

async function testSalesFlow() {
  console.log('\n=== Testing Sales Flow ===')
  
  // Close lead as sale
  const { data: sale, error: saleError } = await closeLeadAsSale('test-lead-id', 1000, 'test-user-id')
  if (saleError) {
    console.error('Close sale failed:', saleError.message)
    return
  }
  console.log('Closed sale:', sale)

  // Verify sale (should create commission)
  const { error: verifyError } = await verifySale(sale[0].id)
  if (verifyError) {
    console.error('Verify sale failed:', verifyError.message)
    return
  }
  console.log('Verified sale and created commission')

  // Get commissions
  const { data: commissions } = await getSalesRepCommissions('test-user-id')
  console.log('Retrieved commissions:', commissions)
}

async function runTests() {
  try {
    await testAuthentication()
    await testLeadsOperations()
    await testSalesFlow()
  } catch (error) {
    console.error('Test failed:', error)
  } finally {
    process.exit(0)
  }
}

runTests()
